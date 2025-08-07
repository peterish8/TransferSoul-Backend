const scraperService = require('./scraperService');
const logger = require('../utils/logger');

class SpotifyService {
  constructor() {
    this.baseUrl = 'https://open.spotify.com';
  }

  // Extract playlist ID from Spotify URL
  extractPlaylistId(url) {
    const match = url.match(/playlist\/([a-zA-Z0-9]+)/);
    return match ? match[1] : null;
  }

  // Scrape playlist information from Spotify
  async scrapePlaylist(playlistUrl) {
    let page = null;
    
    try {
      logger.info(`Scraping Spotify playlist: ${playlistUrl}`);
      
      page = await scraperService.createPage();
      
      // Navigate to playlist
      await page.goto(playlistUrl, { waitUntil: 'networkidle2' });
      
      // Wait for playlist to load
      await scraperService.waitForElementWithRetry(page, '[data-testid="playlist-page"]');
      
      // Extract playlist title
      const playlistTitle = await scraperService.safeTextContent(page, 'h1[data-encore-id="text"]');
      
      // Extract tracks
      const tracks = await this.extractTracks(page);
      
      logger.info(`Successfully scraped ${tracks.length} tracks from Spotify playlist`);
      
      return {
        title: playlistTitle || 'Unknown Playlist',
        tracks,
        platform: 'spotify',
        originalUrl: playlistUrl
      };
      
    } catch (error) {
      logger.error('Error scraping Spotify playlist:', error);
      throw new Error(`Failed to scrape Spotify playlist: ${error.message}`);
    } finally {
      if (page) {
        await scraperService.closePage(page);
      }
    }
  }

  // Extract track information from the page
  async extractTracks(page) {
    try {
      // Wait for tracks to load
      await page.waitForSelector('[data-testid="tracklist-row"]', { timeout: 15000 });
      
      // Extract track information
      const tracks = await page.evaluate(() => {
        const trackRows = document.querySelectorAll('[data-testid="tracklist-row"]');
        const extractedTracks = [];
        
        trackRows.forEach((row, index) => {
          try {
            // Get track name
            const trackNameElement = row.querySelector('[data-testid="internal-track-link"]');
            const trackName = trackNameElement?.textContent?.trim();
            
            // Get artist name(s)
            const artistElements = row.querySelectorAll('a[href*="/artist/"]');
            const artists = Array.from(artistElements).map(el => el.textContent?.trim()).filter(Boolean);
            
            // Get track URI for potential future use
            const trackUri = trackNameElement?.href?.match(/track\/([a-zA-Z0-9]+)/)?.[1];
            
            if (trackName && artists.length > 0) {
              extractedTracks.push({
                title: trackName,
                artist: artists.join(', '),
                artists: artists,
                spotifyId: trackUri,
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
      logger.error('Error extracting tracks from Spotify:', error);
      return [];
    }
  }

  // Search for a track on Spotify (for reverse conversion)
  async searchTrack(trackTitle, artist) {
    let page = null;
    
    try {
      const query = encodeURIComponent(`${trackTitle} ${artist}`);
      const searchUrl = `${this.baseUrl}/search/${query}`;
      
      page = await scraperService.createPage();
      await page.goto(searchUrl, { waitUntil: 'networkidle2' });
      
      // Wait for search results
      await page.waitForSelector('[data-testid="search-results"]', { timeout: 10000 });
      
      // Get first track result
      const trackResult = await page.evaluate(() => {
        const firstTrack = document.querySelector('[data-testid="search-results"] [data-testid="internal-track-link"]');
        if (firstTrack) {
          const trackId = firstTrack.href?.match(/track\/([a-zA-Z0-9]+)/)?.[1];
          return {
            spotifyId: trackId,
            url: firstTrack.href
          };
        }
        return null;
      });
      
      return trackResult;
      
    } catch (error) {
      logger.warn(`Failed to search for track "${trackTitle}" by "${artist}" on Spotify:`, error);
      return null;
    } finally {
      if (page) {
        await scraperService.closePage(page);
      }
    }
  }

  // Generate a Spotify playlist URL with tracks (for playlist creation)
  generatePlaylistUrl(tracks) {
    // For now, return a search URL with all tracks
    // In the future, this could create an actual playlist
    const trackQueries = tracks.slice(0, 10).map(track => 
      encodeURIComponent(`${track.title} ${track.artist}`)
    );
    
    return `${this.baseUrl}/search/${trackQueries.join('%20')}`;
  }
}

module.exports = new SpotifyService();
