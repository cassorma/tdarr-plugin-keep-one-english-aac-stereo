# Keep One English AAC Stereo Track (Anime-aware)

A specialized Tdarr plugin designed to standardize audio streams for maximum compatibility while preserving the linguistic integrity of foreign language media (specifically Anime).

## 🛠 How It Works

Most "Keep English" plugins blindly strip all non-English tracks. This plugin is **Anime-aware**, meaning it understands that for many users, the original Japanese audio is as important as the English dub.

### The Logic Flow:
1. **Scan Audio Streams:** The plugin identifies all available audio tracks in the file.
2. **External API Verification:** It queries the **Radarr or Sonarr API** to determine the "Original Language" of the media.
3. **Intelligent Preservation:**
    - **Standard Media:** If the original language is English, it keeps one high-quality English AAC 2ch stereo track and removes others.
    - **Anime/Foreign Media:** If the original language is detected as Japanese (or any non-English language), it preserves **two** tracks: one English AAC 2ch stereo track AND one original language AAC 2ch stereo track.
4. **Normalization:** All preserved tracks are converted to AAC 2ch Stereo to ensure they play on every device, from smart TVs to mobile phones.
5. **Tagging:** Any remaining untagged streams are automatically tagged to prevent future processing loops.

## ⚙️ Configuration & Requirements

To use the "Anime-aware" features, you must provide the plugin with access to your Arr instance:
- **Radarr/Sonarr API Key:** Required for the plugin to verify the original language of the file.
- **Arr URL:** The local network address of your Radarr/Sonarr instance.

## 🎯 Expected Result
- **English Movies:** `[Track 1: English AAC Stereo]`
- **Anime/Foreign Movies:** `[Track 1: Original Language AAC Stereo] [Track 2: English AAC Stereo]`
