describe('app smoke', () => {
  it('forces first-run users through onboarding before entering the shell', async () => {
    await browser.url('/')
    await expect($('aria/正在分析这台机器')).toBeDisplayed()
  })
})
