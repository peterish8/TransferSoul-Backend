const scraperService = require('./scraperService');
const logger = require('../utils/logger');

class YouTubeService {
  constructor() {
    this.baseUrl = 'https://music.youtube.com';
  }

  // Extract playlist ID from YouTube Music URL
  extractPlaylistId(url) {
    const match = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
    return match ? match[1] : null;
  }

  // Scrape playlist information from YouTube Music
  async scrapePlaylist(playlistUrl) {
    let page = null;
    
    try {
      logger.info(`Scraping YouTube Music playlist: ${playlistUrl}`);
      
      page = await scraperService.createPage();
      
      // Navigate to playlist
      await page.goto(playlistUrl, { waitUntil: 'networkidle2' });
      
      // Wait for playlist to load
      await page.waitForTimeout(3000);
      
      // Try to find playlist content
      await scraperService.waitForElementWithRetry(page, 'ytmusic-playlist-header-renderer, .header');
      
      // Extract playlist title
      const playlistTitle = await this.extractPlaylistTitle(page);
      
      // Extract tracks
      const tracks = await this.extractTracks(page);
      
      logger.info(`Successfully scraped ${tracks.length} tracks from YouTube Music playlist`);
      
      return {
        title: playlistTitle || 'Unknown Playlist',
        tracks,
        platform: 'youtube',
        originalUrl: playlistUrl
      };
      
    } catch (error) {
      logger.error('Error scraping YouTube Music playlist:', error);
      throw new Error(`Failed to scrape YouTube Music playlist: ${error.message}`);
    } finally {
      if (page) {
        await scraperService.closePage(page);
      }
    }
  }

  // Extract playlist title
  async extractPlaylistTitle(page) {
    try {
      // Try multiple selectors for playlist title
      const titleSelectors = [
        'ytmusic-detail-header-renderer h2',
        '.title.ytmusic-detail-header-renderer',
        'h1.title',
        '.header .title'
      ];
      
      for (const selector of titleSelectors) {
        const title = await scraperService.safeTextContent(page, selector);
        if (title) {
          return title;
        }
      }
      
      return 'Unknown Playlist';
    } catch (error) {
      logger.warn('Error extracting YouTube Music playlist title:', error);
      return 'Unknown Playlist';
    }
  }

  // Extract track information from the page
  async extractTracks(page) {
    try {
      // Wait for tracks to load
      await page.waitForTimeout(5000);
      
      // Scroll to load more tracks if needed
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
      });
      
      await page.waitForTimeout(2000);
      
      // Extract track information
      const tracks = await page.evaluate(() => {
        const extractedTracks = [];
        
        // Try multiple selectors for track rows
        const trackSelectors = [
          'ytmusic-responsive-list-item-renderer',
          '.song-row',
          '.ytmusic-playlist-shelf-renderer ytmusic-responsive-list-item-renderer'
        ];
        
        let trackElements = [];
        for (const selector of trackSelectors) {
          trackElements = document.querySelectorAll(selector);
          if (trackElements.length > 0) break;
        }
        
        trackElements.forEach((row, index) => {
          try {
            // Get track title
            const titleElement = row.querySelector('a.yt-simple-endpoint[href*="/watch"]') || 
                                row.querySelector('.title a') ||
                                row.querySelector('yt-formatted-string.title');
            
            const trackTitle = titleElement?.textContent?.trim() || 
                              titleElement?.getAttribute('title')?.trim();
            
            // Get artist name
            const artistElement = row.querySelector('yt-formatted-string.subtitle a') ||
                                 row.querySelector('.subtitle a') ||
                                 row.querySelector('.secondary-text a');
            
            const artist = artistElement?.textContent?.trim();
            
            // Get video ID for potential future use
            const videoId = titleElement?.href?.match(/[?&]v=([a-zA-Z0-9_-]+)/)?.[1];
            
            if (trackTitle && artist) {
              extractedTracks.push({
                title: trackTitle,
                artist: artist,
                artists: [artist],
                youtubeId: videoId,
                position: index + 1
              });
            }
          } catch (error) {
            console.warn('Error extracting track:', error);
          }
        });
        
        return extractedTracks;
      });
      
      return tracks;
    } catch (error) {
      logger.error('Error extracting tracks from YouTube Music:', error);
      return [];
    }
  }

  // Search for a track on YouTube Music (for reverse conversion)
  async searchTrack(trackTitle, artist) {
    let page = null;
    
    try {
      const query = encodeURIComponent(`${trackTitle} ${artist}`);
      const searchUrl = `${this.baseUrl}/search?q=${query}`;
      
      page = await scraperService.createPage();
      await page.goto(searchUrl, { waitUntil: 'networkidle2' });
      
      // Wait for search results
      await page.waitForTimeout(3000);
      
      // Get first track result
      const trackResult = await page.evaluate(() => {
        const firstTrack = document.querySelector('ytmusic-responsive-list-item-renderer a[href*="/watch"]');
        if (firstTrack) {
          const videoId = firstTrack.href?.match(/[?&]v=([a-zA-Z0-9_-]+)/)?.[1];
          return {
            youtubeId: videoId,
            url: firstTrack.href
          };
        }
        return null;
      });
      
      return trackResult;
      
    } catch (error) {
      logger.warn(`Failed to search for track "${trackTitle}" by "${artist}" on YouTube Music:`, error);
      return null;
    } finally {
      if (page) {
        await scraperService.closePage(page);
      }
    }
  }

  // Generate a YouTube Music playlist URL with tracks (for playlist creation)
  generatePlaylistUrl(tracks) {
    // For now, return a search URL with the first few tracks
    // In the future, this could create an actual playlist
    const trackQueries = tracks.slice(0, 5).map(track => 
      `${track.title} ${track.artist}`
    ).join(' ');
    
    const query = encodeURIComponent(trackQueries);
    return `${this.baseUrl}/search?q=${query}`;
  }
}

module.exports = new YouTubeService();
