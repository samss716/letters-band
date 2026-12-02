import { useEffect } from "react";
import { supabase } from "./lib/supabase";

function App() {
  useEffect(() => {
    async function testConnection() {
      const { error } = await supabase.from("shows").select("id").limit(1);

      if (error) {
        console.error("Supabase error:", error.message);
      } else {
        console.log("Supabase connection successful!");
      }
    }

    testConnection();
  }, []);

  return (
    <div>
      <h1>Letters</h1>
      <p>Supabase connection test</p>
    </div>
  );
}

export default App;
