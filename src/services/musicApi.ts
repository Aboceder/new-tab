
const API_BASE_URL = 'https://music-api.gdstudio.xyz/api.php';

/**
 * Fetches data from the music API.
 * The API returns data in a JSONP format (e.g., callback({...})),
 * so we need to clean it up before parsing.
 *
 * @param params - The query parameters for the API call.
 * @returns The parsed JSON data or null if an error occurs.
 */
export async function fetchMusicApi(params: Record<string, string>) {
  const url = new URL(API_BASE_URL);
  Object.keys(params).forEach(key => url.searchParams.append(key, params[key]));

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Network response was not ok: ${response.statusText}`);
    }
    
    // The API returns a JSONP-like response, so we need to extract the JSON part.
    const text = await response.text();
    const jsonText = text.replace(/^callback\(/, '').replace(/\)$/, '');
    
    // Handle cases where the cleaned text might be empty or not valid JSON
    if (!jsonText) {
      console.error('API returned empty data after cleanup.');
      return null;
    }

    return JSON.parse(jsonText);

  } catch (error) {
    console.error("API Fetch Error:", error);
    return null;
  }
}
