"""
REST API Views for SAM (Stratton All Media) Downloader and Cloud Media Backend.
"""

import sys
import json
import logging
import requests
from django.http import StreamingHttpResponse, HttpResponse, JsonResponse
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
import yt_dlp

from .services.ytdlp_service import extract_media_info, detect_platform

logger = logging.getLogger(__name__)

class HealthCheckView(APIView):
    """System and engine health check endpoint."""
    def get(self, request):
        return Response({
            'status': 'healthy',
            'service': 'Stratton All Media (SAM) API',
            'version': '2.0.0',
            'ytdlp_version': yt_dlp.version.__version__,
            'python_version': sys.version.split(' ')[0],
            'features': [
                'universal_downloader',
                'format_extraction',
                'batch_extraction',
                'stream_proxy',
                'audio_extraction',
                'platform_detection'
            ]
        }, status=status.HTTP_200_OK)


class SupportedPlatformsView(APIView):
    """Returns the list and metadata of supported platforms."""
    def get(self, request):
        platforms = [
            {
                'name': 'YouTube',
                'key': 'youtube',
                'icon': 'youtube',
                'color': '#FF0000',
                'supports': ['Videos up to 4K', 'Shorts', 'Audio MP3', 'Subtitles'],
                'sample_url': 'https://youtube.com/watch?v=...'
            },
            {
                'name': 'TikTok',
                'key': 'tiktok',
                'icon': 'music',
                'color': '#00F2FE',
                'supports': ['HD Videos (No Watermark)', 'Audios', 'Photos'],
                'sample_url': 'https://tiktok.com/@user/video/...'
            },
            {
                'name': 'Instagram',
                'key': 'instagram',
                'icon': 'instagram',
                'color': '#E1306C',
                'supports': ['Reels', 'Posts / Videos', 'Carousels', 'Audio'],
                'sample_url': 'https://instagram.com/reel/...'
            },
            {
                'name': 'X / Twitter',
                'key': 'twitter',
                'icon': 'twitter',
                'color': '#1DA1F2',
                'supports': ['HD Video Clips', 'GIFs', 'Audio spaces'],
                'sample_url': 'https://x.com/user/status/...'
            },
            {
                'name': 'Facebook',
                'key': 'facebook',
                'icon': 'facebook',
                'color': '#1877F2',
                'supports': ['Reels', 'Watch Videos', 'Public Clips'],
                'sample_url': 'https://facebook.com/watch/?v=...'
            },
            {
                'name': 'Reddit',
                'key': 'reddit',
                'icon': 'reddit',
                'color': '#FF4500',
                'supports': ['HD Videos with Audio', 'Gifs'],
                'sample_url': 'https://reddit.com/r/.../comments/...'
            },
            {
                'name': 'Pinterest',
                'key': 'pinterest',
                'icon': 'pin',
                'color': '#BD081C',
                'supports': ['Idea Pins', 'Video Pins', 'Images'],
                'sample_url': 'https://pinterest.com/pin/...'
            },
            {
                'name': 'SoundCloud',
                'key': 'soundcloud',
                'icon': 'cloud',
                'color': '#FF5500',
                'supports': ['High Bitrate Music Tracks', 'Playlists'],
                'sample_url': 'https://soundcloud.com/artist/track'
            },
            {
                'name': 'Vimeo',
                'key': 'vimeo',
                'icon': 'video',
                'color': '#1AB7EA',
                'supports': ['High Definition 1080p/4K Videos'],
                'sample_url': 'https://vimeo.com/...'
            },
            {
                'name': 'Twitch',
                'key': 'twitch',
                'icon': 'tv',
                'color': '#9146FF',
                'supports': ['Clips', 'Highlights', 'VODs'],
                'sample_url': 'https://clips.twitch.tv/...'
            }
        ]
        return Response({'success': True, 'platforms': platforms}, status=status.HTTP_200_OK)


class ExtractMediaView(APIView):
    """
    Extracts video/audio metadata, resolutions, direct download URLs from any link.
    Payload: { "url": "https://..." }
    """
    def post(self, request):
        url = request.data.get('url')
        if not url:
            return Response({
                'success': False,
                'error': 'Missing required "url" parameter in request body.'
            }, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            media_data = extract_media_info(url)
            return Response(media_data, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f"Error extracting media for {url}: {str(e)}", exc_info=True)
            return Response({
                'success': False,
                'error': str(e),
                'url': url,
            }, status=status.HTTP_422_UNPROCESSABLE_ENTITY)


class BatchExtractMediaView(APIView):
    """
    Extracts multiple video links in a single request for batch downloads.
    Payload: { "urls": ["url1", "url2", "url3"] }
    """
    def post(self, request):
        urls = request.data.get('urls', [])
        if not urls or not isinstance(urls, list):
            return Response({
                'success': False,
                'error': '"urls" must be a non-empty array of URL strings.'
            }, status=status.HTTP_400_BAD_REQUEST)
            
        results = []
        for url in urls[:10]: # limit to max 10 batch items per call
            try:
                data = extract_media_info(url)
                results.append(data)
            except Exception as e:
                results.append({
                    'success': False,
                    'url': url,
                    'error': str(e)
                })
                
        return Response({'success': True, 'results': results}, status=status.HTTP_200_OK)


class DirectStreamProxyView(APIView):
    """
    Streams / proxies media files to bypass CORS or hotlink protection on mobile.
    Supports Range header for seeking and resumable downloads.
    """
    def get(self, request):
        target_url = request.query_params.get('url')
        filename = request.query_params.get('filename', 'media_file.mp4')
        
        if not target_url:
            return Response({'error': 'Missing "url" query parameter.'}, status=status.HTTP_400_BAD_REQUEST)
            
        # Headers to forward from client to remote CDN
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        }
        if 'HTTP_RANGE' in request.META:
            headers['Range'] = request.META['HTTP_RANGE']
            
        try:
            req = requests.get(target_url, headers=headers, stream=True, timeout=30)
            
            response = StreamingHttpResponse(
                req.iter_content(chunk_size=64 * 1024),
                status=req.status_code,
                content_type=req.headers.get('Content-Type', 'application/octet-stream')
            )
            
            # Forward essential headers
            for header in ['Content-Length', 'Content-Range', 'Accept-Ranges']:
                if header in req.headers:
                    response[header] = req.headers[header]
                    
            response['Content-Disposition'] = f'inline; filename="{filename}"'
            return response
        except Exception as e:
            return Response({'error': f'Streaming proxy error: {str(e)}'}, status=status.HTTP_502_BAD_GATEWAY)
