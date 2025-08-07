const spotifyService = require('../services/spotifyService');
const youtubeService = require('../services/youtubeService');
const logger = require('../utils/logger');

class PlaylistController {
  async convertPlaylist(req, res) {
    try {
      const { sourcePlatform, targetPlatform, playlistUrl } = req.body;
      
      logger.info(`Converting playlist from ${sourcePlatform} to ${targetPlatform}`, {
        url: playlistUrl
      });

      // Step 1: Scrape the source playlist
      let sourcePlaylist;
      if (sourcePlatform === 'spotify') {
        sourcePlaylist = await spotifyService.scrapePlaylist(playlistUrl);
      } else if (sourcePlatform === 'youtube') {
        sourcePlaylist = await youtubeService.scrapePlaylist(playlistUrl);
      } else {
        return res.status(400).json({
          status: 'error',
          message: 'Unsupported source platform'
        });
      }

      if (!sourcePlaylist || !sourcePlaylist.tracks || sourcePlaylist.tracks.length === 0) {
        return res.status(400).json({
          status: 'error',
          message: 'No tracks found in the source playlist. Please ensure the playlist is public and contains tracks.'
        });
      }

      // Step 2: Search for tracks on target platform
      const convertedTracks = await this.searchTracksOnTargetPlatform(
        sourcePlaylist.tracks,
        targetPlatform
      );

      // Step 3: Generate target playlist URL
      let convertedPlaylistUrl;
      if (targetPlatform === 'spotify') {
        convertedPlaylistUrl = spotifyService.generatePlaylistUrl(convertedTracks);
      } else if (targetPlatform === 'youtube') {
        convertedPlaylistUrl = youtubeService.generatePlaylistUrl(convertedTracks);
      }

      // Step 4: Prepare response
      const successfulMatches = convertedTracks.filter(track => track.found).length;
      const matchPercentage = Math.round((successfulMatches / sourcePlaylist.tracks.length) * 100);

      logger.info(`Conversion completed: ${successfulMatches}/${sourcePlaylist.tracks.length} tracks found (${matchPercentage}%)`);

      res.json({
        status: 'success',
        convertedPlaylistUrl,
        originalPlaylist: {
          title: sourcePlaylist.title,
          platform: sourcePlatform,
          trackCount: sourcePlaylist.tracks.length
        },
        conversionStats: {
          totalTracks: sourcePlaylist.tracks.length,
          foundTracks: successfulMatches,
          matchPercentage
        },
        tracks: convertedTracks.map(track => ({
          original: {
            title: track.title,
            artist: track.artist
          },
          found: track.found,
          targetUrl: track.targetUrl || null
        }))
      });

    } catch (error) {
      logger.error('Error in playlist conversion:', error);
      
      res.status(500).json({
        status: 'error',
        message: error.message || 'Failed to convert playlist. Please try again later.'
      });
    }
  }

  async searchTracksOnTargetPlatform(tracks, targetPlatform) {
    const convertedTracks = [];
    const maxConcurrent = 3; // Limit concurrent searches to avoid rate limiting
    
    logger.info(`Searching ${tracks.length} tracks on ${targetPlatform}`);

    // Process tracks in batches to avoid overwhelming the target platform
    for (let i = 0; i < tracks.length; i += maxConcurrent) {
      const batch = tracks.slice(i, i + maxConcurrent);
      
      const batchPromises = batch.map(async (track) => {
        try {
          let searchResult = null;
          
          if (targetPlatform === 'spotify') {
            searchResult = await spotifyService.searchTrack(track.title, track.artist);
          } else if (targetPlatform === 'youtube') {
            searchResult = await youtubeService.searchTrack(track.title, track.artist);
          }

          return {
            ...track,
            found: !!searchResult,
            targetUrl: searchResult?.url || null,
            targetId: searchResult?.spotifyId || searchResult?.youtubeId || null
          };
        } catch (error) {
          logger.warn(`Failed to search for track: ${track.title} by ${track.artist}`, error);
          return {
            ...track,
            found: false,
            targetUrl: null,
            targetId: null
          };
        }
      });

      const batchResults = await Promise.all(batchPromises);
      convertedTracks.push(...batchResults);

      // Add delay between batches to be respectful to the platforms
      if (i + maxConcurrent < tracks.length) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    return convertedTracks;
  }
}

module.exports = new PlaylistController();
