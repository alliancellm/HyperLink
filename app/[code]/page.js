import { supabase } from '../../lib/supabase';
import { redirect, notFound } from 'next/navigation';
import { headers } from 'next/headers';

export const dynamic = 'force-dynamic';

function parseAdvancedUserAgent(ua) {
  if (!ua) return { os: 'Diğer', os_version: 'Bilinmiyor', browser: 'Diğer', browser_version: 'Bilinmiyor', device: 'Masaüstü' };
  
  const lower = ua.toLowerCase();
  let os = 'Diğer';
  let os_version = 'Bilinmiyor';
  let browser = 'Diğer';
  let browser_version = 'Bilinmiyor';
  let device = 'Masaüstü';

  // Cihaz Tipi Tespiti
  if (lower.includes('ipad') || lower.includes('tablet')) {
    device = 'Tablet';
  } else if (lower.includes('mobile') || lower.includes('iphone') || lower.includes('android')) {
    device = 'Mobil';
  }

  // İşletim Sistemi ve Versiyon Tespiti
  if (lower.includes('windows')) {
    os = 'Windows';
    const match = ua.match(/Windows NT ([\d.]+)/);
    os_version = match ? match[1] : 'Bilinmiyor';
  } else if (lower.includes('macintosh') || lower.includes('mac os x')) {
    os = 'macOS';
    const match = ua.match(/Mac OS X ([\d_]+)/);
    os_version = match ? match[1].replace(/_/g, '.') : 'Bilinmiyor';
  } else if (lower.includes('android')) {
    os = 'Android';
    const match = ua.match(/Android ([\d.]+)/);
    os_version = match ? match[1] : 'Bilinmiyor';
  } else if (lower.includes('iphone') || lower.includes('ipad')) {
    os = 'iOS';
    const match = ua.match(/OS ([\d_]+)/);
    os_version = match ? match[1].replace(/_/g, '.') : 'Bilinmiyor';
  } else if (lower.includes('linux')) {
    os = 'Linux';
  }

  // Tarayıcı ve Versiyon Tespiti
  if (lower.includes('edg/')) {
    browser = 'Edge';
    const match = ua.match(/Edg\/([\d.]+)/);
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

  const { data: link, error: linkError } = await supabase
    .from('links')
    .select('id, original_url, clicks')
    .eq('short_code', code)
    .maybeSingle();

  if (linkError || !link) notFound();

  const headerList = await headers();
  const userAgent = headerList.get('user-agent') || '';
  
  // Bulut sağlayıcı başlıklarından ağ ve konum verilerini çıkarma
  const ip = headerList.get('x-real-ip') || headerList.get('x-forwarded-for') || '0.0.0.0';
  const country = headerList.get('x-vercel-ip-country') || 'Bilinmiyor';
  const city = headerList.get('x-vercel-ip-country-region') || 'Bilinmiyor';
   

  const uaData = parseAdvancedUserAgent(userAgent);

  await Promise.all([
    supabase.from('analytics').insert([{
      link_id: link.id,
      os: uaData.os,
      os_version: uaData.os_version,
      browser: uaData.browser,
      browser_version: uaData.browser_version,
      device_type: uaData.device,
      ip: ip.split(',')[0].trim(),
      country: country,
      city: city,
      isp: headerList.get('x-vercel-ip-as-description') || 'Bilinmiyor'
    }]),
    supabase.from('links').update({ clicks: (link.clicks || 0) + 1 }).eq('id', link.id)
  ]);

  redirect(link.original_url);
}