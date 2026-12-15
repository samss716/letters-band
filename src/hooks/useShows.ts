
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

// Matches columns in Supabase shows table.
export interface Show {
  id: number;
  date: string;
  venue: string;
  city: string;
  state: string;
  ticket_url: string | null;
  is_published: boolean;
  created_at: string;
  notes: string | null;
}

// Get today's date in the visitor's local calendar timezone.
// avoids UTC date shifts when filtering today's shows.
function getLocalToday() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Format Supabase date into the style used by ShowCard.
// Example: DEC. 6, 2026
export function formatShowDate(dateString: string) {
  const [year, month, day] = dateString.split("-").map(Number);

  const months = [
    "JAN.", "FEB.", "MAR.", "APR.", "MAY.", "JUN.",
    "JUL.", "AUG.", "SEP.", "OCT.", "NOV.", "DEC.",
  ];

  return `${months[month - 1]} ${day}, ${year}`;
}

export function useShows(limit: number) {
  const [shows, setShows] = useState<Show[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchShows() {
      setLoading(true);
      setError(null);

      const today = getLocalToday();

      const { data, error } = await supabase
        .from("shows")
        .select("*")
        .eq("is_published", true)
        .gte("date", today)
        .order("date", { ascending: true })
        .limit(limit);

      if (cancelled) return;

      if (error) {
        console.error("Error fetching shows:", error);
        setError(error.message);
        setShows([]);
      } else {
        setShows((data ?? []) as Show[]);
      }

      setLoading(false);
    }

    fetchShows();

    return () => {
      cancelled = true;
    };
  }, [limit]);

  return { shows, loading, error };
}
