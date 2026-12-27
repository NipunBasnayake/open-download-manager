# Media downloads

Open Download Manager supports user-initiated downloads of supported direct media files through the browser's native Downloads API. Media records use the same queue, progress, pause/resume, retry, and history flow as other downloads.

## Supported sources and formats

Supported remote sources are direct HTTP or HTTPS URLs for MP4, WebM, MOV, MKV, MP3, WAV, M4A, AAC, OGG, FLAC, JPG/JPEG, PNG, WebP, GIF, and AVIF files. MIME types are used when a direct URL has no useful extension. The extension is used as a fallback when a response MIME type is not available. There is no transcoding.

HTML5 media is supported only when the user supplies the actual direct media URL. An HTML page, playlist, concealed stream, DRM-protected resource, or encrypted source is not extracted.

## Providers

The media engine has a typed provider registry. `DirectMediaProvider` handles ordinary direct files, `GenericHtml5MediaProvider` handles a user-supplied direct HTML5 source, and `AuthorizedOriginalMediaProvider` handles a direct URL explicitly identified by the user as a creator-owned original. TikTok, Instagram, YouTube, and Facebook adapters only recognize public platform URLs and show official download or creator-export guidance. They do not scrape pages, call private APIs, collect credentials, or remove watermarks.

## Creator originals

The Media workspace accepts a local video, audio, or image file through the browser file picker. The actual file and its filename, type, size, and modification time are stored in a separate local IndexedDB collection. No processing is performed to remove watermarks, usernames, or attribution. A remote original URL must be a direct source controlled by the user and is still downloaded through the normal queue.

## Browser limitations

Transfer behavior, progress precision, pause/resume support, filename conflict handling, and authentication behavior are provided by the browser Downloads API and the remote server. The extension does not request broad host permissions and does not store authentication credentials or cookies. A server that requires an authenticated browser session may reject a download; the user must use an officially supported export or provide an authorized direct source.

## Restrictions and privacy

Only download media you own or are authorized to access. The extension does not bypass DRM, paywalls, encryption, platform restrictions, or private endpoints, and it never promises watermark-free output from a platform-generated copy. Download metadata, imported original files, and settings remain in local IndexedDB. URLs are passed to the browser's native Downloads API and are not sent to an Open Download Manager service.
