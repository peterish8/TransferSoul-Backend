# SongTransfer Backend

A Node.js backend API for converting playlists between Spotify and YouTube Music platforms. This service scrapes public playlists and provides conversion functionality without requiring user authentication.

## Features

- Convert Spotify playlists to YouTube Music format
- Convert YouTube Music playlists to Spotify format
- No authentication required (works with public playlists only)
- Rate limiting and error handling
- Production-ready for Render deployment
- Comprehensive logging and monitoring

## API Endpoints

### POST /api/convert

Convert a playlist from one platform to another.

**Request Body:**
```json
{
  "sourcePlatform": "spotify" | "youtube",
  "targetPlatform": "youtube" | "spotify", 
  "playlistUrl": "https://open.spotify.com/playlist/..."
}
```

**Response:**
```json
{
  "status": "success",
  "convertedPlaylistUrl": "https://music.youtube.com/search?q=...",
  "originalPlaylist": {
    "title": "My Playlist",
    "platform": "spotify",
    "trackCount": 25
  },
  "conversionStats": {
    "totalTracks": 25,
    "foundTracks": 23,
    "matchPercentage": 92
  },
  "tracks": [...]
}
```

### GET /api/status

Get service status and information.

### GET /health

Health check endpoint for monitoring.

## Local Development

1. **Clone and install dependencies:**
```bash
git clone <repository-url>
cd songtransfer-backend
npm install
```

2. **Set up environment variables:**
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Start development server:**
```bash
npm run dev
```

The server will start on `http://localhost:3000`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment mode | `development` |
| `PUPPETEER_HEADLESS` | Run browser in headless mode | `true` |
| `PUPPETEER_TIMEOUT` | Browser timeout in ms | `30000` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window | `900000` |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | `100` |
| `LOG_LEVEL` | Logging level | `info` |

## Deployment on Render

1. **Connect your repository to Render**
2. **Use the provided `render.yaml` configuration**
3. **Set environment variables in Render dashboard**
4. **Deploy!**

The service will be available at your Render URL with automatic health checks.

## Supported Playlist URLs

### Spotify
- `https://open.spotify.com/playlist/{id}`
- `https://spotify.com/playlist/{id}`

### YouTube Music
- `https://music.youtube.com/playlist?list={id}`
- `https://youtube.com/playlist?list={id}`

## Limitations

- Only works with public playlists
- Search-based matching (not 100% accurate)
- Rate limited to prevent abuse
- Currently generates search URLs instead of actual playlists

## Future Enhancements

- Actual playlist creation with authentication
- Improved matching algorithms
- Caching for better performance
- Queue system for large playlists
- User accounts and playlist management

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.
