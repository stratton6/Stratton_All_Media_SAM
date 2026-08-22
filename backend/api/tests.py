from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status

class SamApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_health_check(self):
        response = self.client.get('/api/health/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], 'healthy')
        self.assertEqual(response.data['service'], 'Stratton All Media (SAM) API')
        self.assertIn('ytdlp_version', response.data)

    def test_platforms_list(self):
        response = self.client.get('/api/platforms/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['success'])
        self.assertGreater(len(response.data['platforms']), 5)

    def test_extract_missing_url(self):
        response = self.client.post('/api/extract/', {}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(response.data['success'])
