import { redirect, notFound } from 'next/navigation';
import { headers } from 'next/headers';
import { getLinkByShortCode, recordClickAndAnalytics } from '@/lib/data';

export const dynamic = 'force-dynamic';

function isSafeRedirectUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function parseAdvancedUserAgent(ua) {
  if (!ua) {
    return {
      os: 'Diğer',
      os_version: 'Bilinmiyor',
      browser: 'Diğer',
      browser_version: 'Bilinmiyor',
      device: 'Masaüstü',
    };
  }

  const lower = ua.toLowerCase();
  let os = 'Diğer';
  let os_version = 'Bilinmiyor';
  let browser = 'Diğer';
  let browser_version = 'Bilinmiyor';
  let device = 'Masaüstü';

  if (lower.includes('ipad') || lower.includes('tablet')) {
    device = 'Tablet';
  } else if (lower.includes('mobile') || lower.includes('iphone') || lower.includes('android')) {
    device = 'Mobil';
  }

  // iOS/Android, macOS'tan önce kontrol edilmeli (iOS UA'sı "like Mac OS X" içerir)
  if (lower.includes('iphone') || lower.includes('ipad') || lower.includes('ipod')) {
    os = 'iOS';
    const match = ua.match(/OS ([\d_]+)/);
    os_version = match ? match[1].replace(/_/g, '.') : 'Bilinmiyor';
  } else if (lower.includes('android')) {
    os = 'Android';
    const match = ua.match(/Android ([\d.]+)/);
    os_version = match ? match[1] : 'Bilinmiyor';
  } else if (lower.includes('windows')) {
    os = 'Windows';
    const match = ua.match(/Windows NT ([\d.]+)/);
    os_version = match ? match[1] : 'Bilinmiyor';
  } else if (lower.includes('macintosh') || lower.includes('mac os x')) {
    os = 'macOS';
    const match = ua.match(/Mac OS X ([\d_]+)/);
    os_version = match ? match[1].replace(/_/g, '.') : 'Bilinmiyor';
  } else if (lower.includes('linux')) {
    os = 'Linux';
  }

  if (lower.includes('edg/') || lower.includes('edga/') || lower.includes('edgios/')) {
    browser = 'Edge';
    const match = ua.match(/Edg(?:A|iOS)?\/([\d.]+)/);
    browser_version = match ? match[1] : 'Bilinmiyor';
  } else if (lower.includes('opr/') || lower.includes('opera')) {
    browser = 'Opera';
    const match = ua.match(/(?:OPR|Opera)\/([\d.]+)/);
    browser_version = match ? match[1] : 'Bilinmiyor';
  } else if (lower.includes('crios/')) {
    browser = 'Chrome';
    const match = ua.match(/CriOS\/([\d.]+)/);
    browser_version = match ? match[1] : 'Bilinmiyor';
  } else if (lower.includes('fxios/')) {
    browser = 'Firefox';
    const match = ua.match(/FxiOS\/([\d.]+)/);
    browser_version = match ? match[1] : 'Bilinmiyor';
  } else if (lower.includes('chrome') && !lower.includes('chromium')) {
    browser = 'Chrome';
    const match = ua.match(/Chrome\/([\d.]+)/);
    browser_version = match ? match[1] : 'Bilinmiyor';
  } else if (lower.includes('firefox')) {
    browser = 'Firefox';
    const match = ua.match(/Firefox\/([\d.]+)/);
    browser_version = match ? match[1] : 'Bilinmiyor';
  } else if (lower.includes('safari') && !lower.includes('chrome')) {
    browser = 'Safari';
    const match = ua.match(/Version\/([\d.]+)/);
    browser_version = match ? match[1] : 'Bilinmiyor';
  }

  return { os, os_version, browser, browser_version, device };
}

export default async function RedirectPage({ params }) {
  const { code } = await params;

  const link = getLinkByShortCode(code);

  if (!link || !isSafeRedirectUrl(link.original_url)) {
    notFound();
  }

  const headerList = await headers();
  const isPrefetch =
    headerList.get('next-router-prefetch') === '1' ||
    headerList.get('purpose') === 'prefetch' ||
    headerList.get('sec-purpose')?.includes('prefetch');

  if (!isPrefetch) {
    const userAgent = headerList.get('user-agent') || '';
    const rawIp = headerList.get('x-real-ip') || headerList.get('x-forwarded-for') || '127.0.0.1';
    const country =
      headerList.get('cf-ipcountry') ||
      headerList.get('x-country-code') ||
      headerList.get('x-geo-country') ||
      headerList.get('x-vercel-ip-country') ||
      'Yerel Ağ';
    const city =
      headerList.get('x-geo-city') ||
      headerList.get('x-vercel-ip-city') ||
      headerList.get('x-vercel-ip-country-region') ||
      'Yerel Ağ';
    const isp =
      headerList.get('x-geo-isp') ||
      headerList.get('x-vercel-ip-as-description') ||
      'Yerel Ağ';

    const uaData = parseAdvancedUserAgent(userAgent);

    recordClickAndAnalytics(link.id, {
      os: uaData.os,
      os_version: uaData.os_version,
      browser: uaData.browser,
      browser_version: uaData.browser_version,
      device_type: uaData.device,
      ip: rawIp.split(',')[0].trim(),
      country,
      city,
      isp,
    });
  }

  redirect(link.original_url);
}
