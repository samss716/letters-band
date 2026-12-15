
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

// Matches your site_content table
export interface SiteContent {
  id: number;
  created_at: string;
  updated_at: string | null;

  // Text content
  abt_text_header: string | null;
  abt_text_body: string | null;

  hp_text_header: string | null;
  hp_text_body: string | null;

  shws_text_header: string | null;
  shws_text_body: string | null;
  shws_tagline: string | null;

  music_text_header: string | null;
  music_text_body: string | null;

  // Audio Track
  audio_track: string | null;
  audio_title: string | null;
  audio_number: number | null;

  // Image paths
  hero_image: string | null;
  band_img_ABT: string | null;
  band_img_HP: string | null;
  band_img_SHWS: string | null;
  hero_music: string | null;
}

export function useSiteContent() {
  const [siteContent, setSiteContent] =
    useState<SiteContent | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchSiteContent() {
      const { data, error } = await supabase
        .from("site_content")
        .select("*")
        .eq("id", 1)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        console.error("Error fetching site content:", error);
        setError(error.message);
      } else {
        setSiteContent(data as SiteContent | null);
      }

      setLoading(false);
    }

    fetchSiteContent();

    return () => {
      cancelled = true;
    };
  }, []);

  return { siteContent, loading, error };
}

// Converts a stored bucket path into a public image URL
export function getSiteImageUrl(path: string | null | undefined) {
  if (!path) return "";

  const { data } = supabase.storage
    .from("site-images")
    .getPublicUrl(path);

  return data.publicUrl;
}

//audio hlper function
export function getSiteAudioUrl(path: string | null | undefined) {
  if (!path) return "";

  const { data } = supabase.storage
    .from("site-images")
    .getPublicUrl(path);

  return data.publicUrl;
}
