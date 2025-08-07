const puppeteer = require('puppeteer');
const logger = require('../utils/logger');

class ScraperService {
  constructor() {
    this.browser = null;
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) return;

    try {
      this.browser = await puppeteer.launch({
        headless: process.env.PUPPETEER_HEADLESS !== 'false',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--single-process',
          '--disable-gpu'
        ]
      });
      this.isInitialized = true;
      logger.info('Puppeteer browser initialized');
    } catch (error) {
      logger.error('Failed to initialize Puppeteer browser:', error);
      throw error;
    }
  }

  async createPage() {
    if (!this.isInitialized) {
      await this.initialize();
    }

    const page = await this.browser.newPage();
    
    // Set user agent to avoid detection
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
    
    // Set viewport
    await page.setViewport({ width: 1366, height: 768 });
    
    // Set timeout
    page.setDefaultTimeout(parseInt(process.env.PUPPETEER_TIMEOUT) || 30000);
    
    return page;
  }

  async closePage(page) {
    if (page && !page.isClosed()) {
      await page.close();
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.isInitialized = false;
      logger.info('Puppeteer browser closed');
    }
  }

  // Utility method to wait for element with retry
  async waitForElementWithRetry(page, selector, maxRetries = 3) {
    for (let i = 0; i < maxRetries; i++) {
      try {
        await page.waitForSelector(selector, { timeout: 10000 });
        return true;
      } catch (error) {
        if (i === maxRetries - 1) {
          throw error;
        }
        logger.warn(`Retry ${i + 1} for selector: ${selector}`);
        await page.waitForTimeout(2000);
      }
    }
    return false;
  }

  // Utility method to extract text content safely
  async safeTextContent(page, selector) {
    try {
      const element = await page.$(selector);
      if (element) {
        return await page.evaluate(el => el.textContent?.trim(), element);
      }
      return null;
    } catch (error) {
      logger.warn(`Failed to extract text from selector: ${selector}`, error);
      return null;
    }
  }
}

module.exports = new ScraperService();
