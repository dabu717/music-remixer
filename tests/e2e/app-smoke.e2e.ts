describe('app smoke', () => {
  it('shows the home page title after startup', async () => {
    await browser.url('/')
    await expect($('body')).toHaveText(expect.stringContaining('Local Music Remixer'))
  })
})
