/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    return [
      // Lets the browser call same-origin "/api/..." and "/uploads/..." in
      // dev without fighting CORS; production can also set this up behind
      // one reverse proxy if preferred.
      { source: '/uploads/:path*', destination: `${apiUrl}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
