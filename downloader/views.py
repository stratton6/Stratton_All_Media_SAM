from django.shortcuts import render

def downloader_home(request):
    return render(request, 'downloader.html')
