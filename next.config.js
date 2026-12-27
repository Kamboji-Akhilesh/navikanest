const headers = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
];
const config = {
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: '22mb' } },
  headers: async () => [{ source: '/:path*', headers }, { source: '/reset', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] }],
};
export default config;
