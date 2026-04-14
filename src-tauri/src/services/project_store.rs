use std::fs;
use std::path::{Path, PathBuf};

use rusqlite::{params, Connection, OptionalExtension};
use uuid::Uuid;

use super::task_orchestrator::{
    build_generation_request, humanize_status, humanize_template, GenerationJob, GenerationRequest,
    JobStatus, ProjectListItem, Variant,
};

pub struct ProjectStore {
    db_path: PathBuf,
}

impl ProjectStore {
    pub fn open(path: impl AsRef<Path>) -> rusqlite::Result<Self> {
        let store = Self {
            db_path: path.as_ref().to_path_buf(),
        };

        store.init_schema()?;
        Ok(store)
    }

    pub fn open_default() -> Result<Self, String> {
        let base_dir = dirs::data_local_dir()
            .or_else(|| std::env::current_dir().ok())
            .ok_or_else(|| "failed to resolve local data directory".to_string())?;
        let app_dir = base_dir.join("local-music-remixer");

        fs::create_dir_all(&app_dir)
            .map_err(|error| format!("failed to create project store directory: {error}"))?;

        Self::open(app_dir.join("projects.sqlite3"))
            .map_err(|error| format!("failed to open project store: {error}"))
    }

    pub fn create_job(&self, request: GenerationRequest) -> rusqlite::Result<GenerationJob> {
        let connection = self.connect()?;
        let project_id = Uuid::new_v4().to_string();
        let job_id = Uuid::new_v4().to_string();
        let entry_mode = if request.task_type == "remix" {
            "remix"
        } else {
            "text"
        };

        connection.execute(
            "INSERT INTO projects (id, title, entry_mode) VALUES (?1, ?2, ?3)",
            params![
                project_id,
                humanize_template(&request.style_template),
                entry_mode
            ],
        )?;

        connection.execute(
            "INSERT INTO jobs (id, project_id, task_type, style_template, intent_text, status) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![
                job_id,
                project_id,
                request.task_type,
                request.style_template,
                request.intent_text,
                job_status_to_str(&JobStatus::Pending),
            ],
        )?;

        Ok(GenerationJob {
            project_id,
            job_id,
            status: JobStatus::Pending,
            request,
            variants: vec![],
            error_message: None,
            sequence: 0,
        })
    }

    pub fn get_job(&self, job_id: &str) -> rusqlite::Result<Option<GenerationJob>> {
        let connection = self.connect()?;
        let row = connection
            .query_row(
                "SELECT project_id, id, status, task_type, style_template, intent_text, error_message FROM jobs WHERE id = ?1",
                [job_id],
                |row| {
                    Ok((
                        row.get::<_, String>(0)?,
                        row.get::<_, String>(1)?,
                        row.get::<_, String>(2)?,
                        row.get::<_, String>(3)?,
                        row.get::<_, String>(4)?,
                        row.get::<_, String>(5)?,
                        row.get::<_, Option<String>>(6)?,
                    ))
                },
            )
            .optional()?;

        let Some((
            project_id,
            job_id,
            status,
            task_type,
            style_template,
            intent_text,
            error_message,
        )) = row
        else {
            return Ok(None);
        };

        let mut statement = connection.prepare(
            "SELECT id, name, failed FROM variants WHERE job_id = ?1 ORDER BY rowid ASC",
        )?;
        let variants = statement
            .query_map([job_id.as_str()], |row| {
                Ok(Variant {
                    id: row.get(0)?,
                    name: row.get(1)?,
                    failed: row.get::<_, i64>(2)? != 0,
                })
            })?
            .collect::<rusqlite::Result<Vec<_>>>()?;

        Ok(Some(GenerationJob {
            project_id,
            job_id,
            status: parse_job_status(&status),
            request: build_generation_request(&task_type, &style_template, &intent_text),
            variants,
            error_message,
            sequence: 0,
        }))
    }

    pub fn update_job_status(&self, job_id: &str, status: JobStatus) -> rusqlite::Result<()> {
        let connection = self.connect()?;

        connection.execute(
            "UPDATE jobs SET status = ?1 WHERE id = ?2",
            params![job_status_to_str(&status), job_id],
        )?;

        Ok(())
    }

    pub fn set_job_variants(&self, job_id: &str, variants: Vec<Variant>) -> rusqlite::Result<()> {
        let mut connection = self.connect()?;
        let transaction = connection.transaction()?;

        transaction.execute(
            "UPDATE jobs SET status = 'completed', completed_at = datetime('now'), error_message = NULL WHERE id = ?1",
            [job_id],
        )?;
        transaction.execute("DELETE FROM variants WHERE job_id = ?1", [job_id])?;

        for variant in variants {
            transaction.execute(
                "INSERT INTO variants (id, job_id, name, failed) VALUES (?1, ?2, ?3, ?4)",
                params![variant.id, job_id, variant.name, i64::from(variant.failed)],
            )?;
        }

        transaction.commit()?;
        Ok(())
    }

    pub fn set_job_error(&self, job_id: &str, error_message: String) -> rusqlite::Result<()> {
        let connection = self.connect()?;

        connection.execute(
            "UPDATE jobs SET status = 'failed', completed_at = datetime('now'), error_message = ?1 WHERE id = ?2",
            params![error_message, job_id],
        )?;

        Ok(())
    }

    pub fn list_projects(&self) -> rusqlite::Result<Vec<ProjectListItem>> {
        let connection = self.connect()?;
        let mut statement = connection.prepare(
            "SELECT projects.id, projects.title, jobs.status, jobs.id
             FROM jobs
             INNER JOIN projects ON projects.id = jobs.project_id
             ORDER BY jobs.rowid DESC",
        )?;

        let projects = statement
            .query_map([], |row| {
                let status = parse_job_status(&row.get::<_, String>(2)?);

                Ok(ProjectListItem {
                    id: row.get(0)?,
                    item_type: "project".to_string(),
                    title: row.get(1)?,
                    updated_at_label: humanize_status(&status).to_string(),
                    favorite: false,
                    job_id: row.get(3)?,
                    status,
                })
            })?
            .collect::<rusqlite::Result<Vec<_>>>()?;

        Ok(projects)
    }

    fn connect(&self) -> rusqlite::Result<Connection> {
        let connection = Connection::open(&self.db_path)?;
        connection.execute_batch(include_str!("../db/schema.sql"))?;
        Ok(connection)
    }

    fn init_schema(&self) -> rusqlite::Result<()> {
        self.connect().map(|_| ())
    }
}

fn job_status_to_str(status: &JobStatus) -> &'static str {
    match status {
        JobStatus::Pending => "pending",
        JobStatus::Running => "running",
        JobStatus::Completed => "completed",
        JobStatus::Failed => "failed",
    }
}

fn parse_job_status(status: &str) -> JobStatus {
    match status {
        "running" => JobStatus::Running,
        "completed" => JobStatus::Completed,
        "failed" => JobStatus::Failed,
        _ => JobStatus::Pending,
    }
}
