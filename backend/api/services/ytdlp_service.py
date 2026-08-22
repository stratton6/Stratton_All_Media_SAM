"""
Enhanced yt-dlp service for universal video/audio extraction, format processing,
and platform detection for SAM (Stratton All Media).
"""

import os
import re
import math
from typing import Dict, Any, List, Optional
import yt_dlp

def format_bytes(size_bytes: Optional[int]) -> str:
    """Formats bytes to human-readable size (MB, GB, etc.)."""
    if not size_bytes or size_bytes <= 0:
        return "Unknown size"
    units = ["B", "KB", "MB", "GB", "TB"]
    i = int(math.floor(math.log(size_bytes, 1024)))
    p = math.pow(1024, i)
    s = round(size_bytes / p, 2)
    return f"{s} {units[i]}"

def detect_platform(url: str) -> Dict[str, str]:
    """Detects platform and returns metadata like brand name, icon, and theme color."""
    url_lower = url.lower()
    
    if "youtube.com" in url_lower or "youtu.be" in url_lower:
        return {"name": "YouTube", "key": "youtube", "color": "#FF0000", "icon": "youtube"}
    elif "tiktok.com" in url_lower:
        return {"name": "TikTok", "key": "tiktok", "color": "#00F2FE", "icon": "music"}
    elif "instagram.com" in url_lower:
        return {"name": "Instagram", "key": "instagram", "color": "#E1306C", "icon": "instagram"}
    elif "twitter.com" in url_lower or "x.com" in url_lower:
        return {"name": "X / Twitter", "key": "twitter", "color": "#1DA1F2", "icon": "twitter"}
    elif "facebook.com" in url_lower or "fb.watch" in url_lower:
        return {"name": "Facebook", "key": "facebook", "color": "#1877F2", "icon": "facebook"}
    elif "reddit.com" in url_lower or "redd.it" in url_lower:
        return {"name": "Reddit", "key": "reddit", "color": "#FF4500", "icon": "reddit"}
    elif "pinterest.com" in url_lower or "pin.it" in url_lower:
        return {"name": "Pinterest", "key": "pinterest", "color": "#BD081C", "icon": "pin"}
    elif "soundcloud.com" in url_lower:
        return {"name": "SoundCloud", "key": "soundcloud", "color": "#FF5500", "icon": "cloud"}
    elif "vimeo.com" in url_lower:
        return {"name": "Vimeo", "key": "vimeo", "color": "#1AB7EA", "icon": "video"}
    elif "twitch.tv" in url_lower:
        return {"name": "Twitch", "key": "twitch", "color": "#9146FF", "icon": "tv"}
    elif "threads.net" in url_lower:
        return {"name": "Threads", "key": "threads", "color": "#000000", "icon": "at-sign"}
    elif "bilibili.com" in url_lower:
        return {"name": "Bilibili", "key": "bilibili", "color": "#00A1D6", "icon": "play-circle"}
    else:
        return {"name": "Web Media", "key": "generic", "color": "#6366F1", "icon": "globe"}

def get_ytdlp_options(extract_flat: bool = False) -> Dict[str, Any]:
    """Returns safe, resilient yt-dlp extraction options."""
    opts = {
        'format': 'best',
        'quiet': True,
        'no_warnings': True,
        'extract_flat': extract_flat,
        'skip_download': True,
        'noplaylist': True,
        'ignoreerrors': True,
        'no_color': True,
        'socket_timeout': 20,
        'http_headers': {
            'User-Agent': (
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) '
                'AppleWebKit/537.36 (KHTML, like Gecko) '
                'Chrome/124.0.0.0 Safari/537.36'
            ),
            'Accept-Language': 'en-US,en;q=0.9',
            'Sec-Fetch-Mode': 'navigate',
        },
    }
    return opts

def process_formats(raw_formats: List[Dict[str, Any]], duration: Optional[int] = None) -> Dict[str, List[Dict[str, Any]]]:
    """
    Parses and categorizes raw formats from yt-dlp into:
    - videos: MP4 / WebM with video (progressive preferred, sorted by resolution)
    - audios: MP3 / M4A / AAC audio-only streams (sorted by bitrate)
    """
    videos_map = {}
    audios_map = {}
    
    for fmt in raw_formats:
        url = fmt.get('url')
        if not url:
            continue
            
        ext = fmt.get('ext', 'mp4').lower()
        format_id = str(fmt.get('format_id', ''))
        vcodec = fmt.get('vcodec', 'none')
        acodec = fmt.get('acodec', 'none')
        height = fmt.get('height') or 0
        width = fmt.get('width') or 0
        abr = fmt.get('abr') or fmt.get('tbr') or 0
        tbr = fmt.get('tbr') or 0
        fps = fmt.get('fps')
        
        has_video = vcodec != 'none' and vcodec != 'none'
        has_audio = acodec != 'none' and acodec != 'none'
        
        filesize = fmt.get('filesize') or fmt.get('filesize_approx')
        if not filesize and duration and tbr:
            # Estimate filesize: (tbr in kbps * duration in seconds) / 8 * 1024
            filesize = int((tbr * 1000 / 8) * duration)
            
        # 1. Video Options (Progressive or high quality video)
        if has_video:
            quality_label = f"{height}p" if height else (f"{width}p" if width else "SD Video")
            if height >= 2160 or width >= 3840:
                label_desc = f"4K Ultra HD ({height}p)"
            elif height >= 1440:
                label_desc = f"2K Quad HD ({height}p)"
            elif height >= 1080:
                label_desc = f"1080p Full HD"
            elif height >= 720:
                label_desc = f"720p HD"
            elif height >= 480:
                label_desc = f"480p SD"
            elif height >= 360:
                label_desc = f"360p Mobile"
            else:
                label_desc = f"{height}p Video" if height else "Standard Video"
                
            key = f"{height}p_{has_audio}_{ext}"
            
            # Prefer MP4 container and streams with both audio and video when available
            video_entry = {
                'format_id': format_id,
                'quality': label_desc,
                'resolution': f"{width}x{height}" if width and height else quality_label,
                'height': height,
                'width': width,
                'fps': fps,
                'ext': ext if ext in ['mp4', 'webm', 'mkv'] else 'mp4',
                'filesize': filesize,
                'filesize_formatted': format_bytes(filesize),
                'has_audio': has_audio,
                'has_video': True,
                'is_audio_only': False,
                'url': url,
                'protocol': fmt.get('protocol', 'https'),
                'vcodec': vcodec,
                'acodec': acodec,
            }
            
            # Keep the best entry for each resolution tier
            res_key = f"{height}p"
            if res_key not in videos_map or (has_audio and not videos_map[res_key]['has_audio']):
                videos_map[res_key] = video_entry
                
        # 2. Audio-only Options
        if (not has_video or fmt.get('vcodec') == 'none') and has_audio:
            bitrate_num = int(abr) if abr else 128
            if bitrate_num >= 300:
                audio_label = f"Ultra Quality ({bitrate_num} kbps)"
            elif bitrate_num >= 240:
                audio_label = f"High Quality ({bitrate_num} kbps)"
            elif bitrate_num >= 160:
                audio_label = f"Standard Quality ({bitrate_num} kbps)"
            else:
                audio_label = f"Compact Audio ({bitrate_num} kbps)"
                
            audio_ext = 'mp3' if 'mp3' in ext else ('m4a' if 'm4a' in ext else ext)
            
            audio_entry = {
                'format_id': format_id,
                'quality': audio_label,
                'bitrate': f"{bitrate_num} kbps",
                'bitrate_num': bitrate_num,
                'ext': audio_ext,
                'filesize': filesize,
                'filesize_formatted': format_bytes(filesize),
                'has_audio': True,
                'has_video': False,
                'is_audio_only': True,
                'url': url,
                'acodec': acodec,
            }
            
            audio_key = f"{bitrate_num}k_{audio_ext}"
            if audio_key not in audios_map:
                audios_map[audio_key] = audio_entry

    # Sort videos by height descending (e.g. 1080p, 720p, 480p, 360p)
    sorted_videos = sorted(
        list(videos_map.values()),
        key=lambda x: (x.get('height', 0), 1 if x.get('has_audio') else 0),
        reverse=True
    )
    
    # Sort audios by bitrate descending (e.g. 320k, 256k, 192k, 128k)
    sorted_audios = sorted(
        list(audios_map.values()),
        key=lambda x: x.get('bitrate_num', 0),
        reverse=True
    )
    
    return {
        'videos': sorted_videos,
        'audios': sorted_audios,
    }

def extract_media_info(url: str) -> Dict[str, Any]:
    """
    Extracts complete metadata and formatted download links from any video link.
    """
    if not url or not isinstance(url, str):
        raise ValueError("A valid URL is required.")
        
    url = url.strip()
    platform_info = detect_platform(url)
    opts = get_ytdlp_options(extract_flat=False)
    
    with yt_dlp.YoutubeDL(opts) as ydl:
        try:
            info = ydl.extract_info(url, download=False)
        except Exception as e:
            # Try fallback without cookies or with generic extractor
            raise RuntimeError(f"Could not extract media from URL: {str(e)}")
            
        if not info:
            raise RuntimeError("No media stream found for the specified URL.")
            
        # If it's a playlist or multiple entries, take the first or primary entry
        if 'entries' in info and info['entries']:
            entries = [e for e in info['entries'] if e]
            if entries:
                info = entries[0]
                
        title = info.get('title') or "Media Download"
        description = info.get('description') or ""
        duration = info.get('duration') or 0
        thumbnail = info.get('thumbnail') or ""
        uploader = info.get('uploader') or info.get('channel') or info.get('creator') or platform_info['name']
        view_count = info.get('view_count') or 0
        webpage_url = info.get('webpage_url') or url
        
        # Raw formats parsing
        raw_formats = info.get('formats') or []
        
        # If single direct stream is returned directly
        if not raw_formats and info.get('url'):
            raw_formats = [{
                'format_id': 'direct',
                'url': info['url'],
                'ext': info.get('ext', 'mp4'),
                'height': info.get('height', 720),
                'width': info.get('width', 1280),
                'vcodec': info.get('vcodec', 'h264'),
                'acodec': info.get('acodec', 'aac'),
                'filesize': info.get('filesize'),
            }]
            
        categorized = process_formats(raw_formats, duration=duration)
        
        # Best direct video URL for quick preview
        best_video_url = None
        if categorized['videos']:
            best_video_url = categorized['videos'][0]['url']
        elif info.get('url'):
            best_video_url = info['url']
            
        return {
            'success': True,
            'title': title,
            'description': description[:500] if description else "",
            'thumbnail': thumbnail,
            'duration': duration,
            'duration_formatted': f"{int(duration // 60):02d}:{int(duration % 60):02d}" if duration else "00:00",
            'uploader': uploader,
            'view_count': view_count,
            'platform': platform_info,
            'webpage_url': webpage_url,
            'best_direct_url': best_video_url,
            'videos': categorized['videos'],
            'audios': categorized['audios'],
            'total_formats': len(categorized['videos']) + len(categorized['audios']),
        }
