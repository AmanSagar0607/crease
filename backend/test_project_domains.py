import unittest

from project_domains import normalize_project_domain


class ProjectDomainTests(unittest.TestCase):
    def test_subdomains_and_pasted_urls(self):
        for value in (
            'true-memory.vercel.app',
            'https://true-memory.vercel.app',
            'https://true-memory.vercel.app/',
            ' https://TRUE-MEMORY.vercel.app/dashboard?view=projects#home ',
        ):
            with self.subTest(value=value):
                self.assertEqual(normalize_project_domain(value), 'true-memory.vercel.app')

    def test_hostname_normalization(self):
        self.assertEqual(normalize_project_domain('app.example.com.'), 'app.example.com')
        self.assertEqual(normalize_project_domain('https://bücher.example'), 'xn--bcher-kva.example')

    def test_invalid_input(self):
        for value in ('', '*.example.com', '-app.example.com', 'app..example.com',
                      'ftp://example.com', 'https://user:pass@example.com',
                      'example.com:3000', 'example .com', 'https://example.com\\@other.com'):
            with self.subTest(value=value), self.assertRaises(ValueError):
                normalize_project_domain(value)


if __name__ == '__main__':
    unittest.main()
