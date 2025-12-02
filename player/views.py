from django.shortcuts import render

def player_home(request):
    return render(request, 'player.html')
