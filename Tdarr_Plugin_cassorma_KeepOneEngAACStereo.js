module.exports.details = function details() {
  return {
    id: 'Tdarr_Plugin_cassorma_KeepOneEngAACStereo',
    Stage: 'Post-processing',
    Name: 'Keep One English AAC Stereo Track (Anime-aware)',
    Type: 'Audio',
    Operation: 'Transcode',
    Description: 'Keeps one English audio track as AAC 2ch. Verifies via Radarr/Sonarr API for the original language — if it differs from English (anime, foreign film), also keeps one track in that language as AAC 2ch. Tags untagged streams. Falls back to heuristic if API unavailable. Removes all other tracks.\n\n',
    Version: '1.17',
    Tags: 'ffmpeg,audio only,post-processing,sonarr,radarr,anime,foreign',
    Link: '',
    Inputs: [
      {
        name: 'ffprobe_path',
        type: 'string',
        defaultValue: '/opt/tdarr/Tdarr_Node/assets/app/ffmpeg/linux_x64/ffprobe',
        inputUI: { type: 'text' },
        tooltip: `Full path to the ffprobe executable.
                  \\nExample:\\n
                  /opt/tdarr/Tdarr_Node/assets/app/ffmpeg/linux_x64/ffprobe
                  \\nExample:\\n
                  /usr/bin/ffprobe`,
      },
      {
        name: 'target_codec',
        type: 'string',
        defaultValue: 'aac',
        inputUI: { type: 'text' },
        tooltip: `Target audio codec to transcode to.
                  \\nExample:\\n
                  aac
                  \\nExample:\\n
                  libmp3lame`,
      },
      {
        name: 'target_bitrate',
        type: 'string',
        defaultValue: '192k',
        inputUI: { type: 'text' },
        tooltip: `Bitrate for transcoded audio.
                  \\nExample:\\n
                  192k
                  \\nExample:\\n
                  256k`,
      },
      {
        name: 'target_channels',
        type: 'string',
        defaultValue: '2',
        inputUI: { type: 'text' },
        tooltip: `Channel count. 2 = stereo, 6 = 5.1.
                  \\nExample:\\n
                  2
                  \\nExample:\\n
                  6`,
      },
      {
        name: 'primary_language',
        type: 'string',
        defaultValue: 'eng',
        inputUI: { type: 'text' },
        tooltip: `Language code to always keep.
                  \\nExample:\\n
                  eng
                  \\nExample:\\n
                  fra`,
      },
      {
        name: 'secondary_language',
        type: 'string',
        defaultValue: 'jpn',
        inputUI: { type: 'text' },
        tooltip: `Fallback language code for heuristic detection when API is unavailable.
                  \\nExample:\\n
                  jpn
                  \\nExample:\\n
                  kor`,
      },
      {
        name: 'use_api_check',
        type: 'boolean',
        defaultValue: true,
        inputUI: {
          type: 'dropdown',
          options: ['true', 'false'],
        },
        tooltip: `If true, queries Radarr/Sonarr /api/v3/parse to check originalLanguage. If false, always uses the heuristic fallback.`,
      },
      {
        name: 'radarr_url',
        type: 'string',
        defaultValue: '',
        inputUI: { type: 'text' },
        tooltip: `Radarr URL (Include http:// or https://).
                  \\nExample:\\n
                  http://192.168.1.1:7878
                  \\nExample:\\n
                  https://radarr.example.com`,
      },
      {
        name: 'radarr_api_key',
        type: 'string',
        defaultValue: '',
        inputUI: { type: 'text' },
        tooltip: 'Your Radarr API key',
      },
      {
        name: 'sonarr_url',
        type: 'string',
        defaultValue: '',
        inputUI: { type: 'text' },
        tooltip: `Sonarr URL (Include http:// or https://).
                  \\nExample:\\n
                  http://192.168.1.1:8989
                  \\nExample:\\n
                  https://sonarr.example.com`,
      },
      {
        name: 'sonarr_api_key',
        type: 'string',
        defaultValue: '',
        inputUI: { type: 'text' },
        tooltip: 'Your Sonarr API key',
      },
    ],
  };
}

module.exports.plugin = async function plugin(file, librarySettings, inputs, otherArguments) {
  var response = {
    processFile: false,
    preset: '',
    container: `.${file.container}`,
    handBrakeMode: false,
    FFmpegMode: true,
    reQueueAfter: false,
    infoLog: ''
  };

  // --- Language name to ISO 639-2/B code mapping ---
  var langNameToCode = {
    'english': 'eng',
    'japanese': 'jpn',
    'korean': 'kor',
    'french': 'fra',
    'german': 'ger',
    'spanish': 'spa',
    'chinese': 'chi',
    'mandarin': 'chi',
    'cantonese': 'yue',
    'italian': 'ita',
    'portuguese': 'por',
    'russian': 'rus',
    'arabic': 'ara',
    'hindi': 'hin',
    'dutch': 'dut',
    'turkish': 'tur',
    'polish': 'pol',
    'swedish': 'swe',
    'norwegian': 'nor',
    'danish': 'dan',
    'finnish': 'fin',
    'greek': 'gre',
    'hebrew': 'heb',
    'thai': 'tha',
    'vietnamese': 'vie',
    'indonesian': 'ind',
    'malay': 'msa',
    'czech': 'cze',
    'hungarian': 'hun',
    'romanian': 'ron',
    'ukrainian': 'ukr',
    'catalan': 'cat',
    'swiss german': 'gsw',
    'scottish gaelic': 'gla',
    'welsh': 'cym',
    'irish': 'gle',
    'basque': 'eus',
    'galician': 'glg',
    'icelandic': 'ice',
    'latvian': 'lav',
    'lithuanian': 'lit',
    'slovak': 'slk',
    'slovenian': 'slv',
    'estonian': 'est',
    'croatian': 'hrv',
    'serbian': 'srp',
    'bulgarian': 'bul',
    'albanian': 'sqi',
    'georgian': 'kat',
    'armenian': 'hye',
    'azerbaijani': 'aze',
    'kazakh': 'kaz',
    'uzbek': 'uzb',
    'tagalog': 'tgl',
    'filipino': 'tgl',
    'burmese': 'mya',
    'khmer': 'khm',
    'lao': 'lao',
    'nepali': 'nep',
    'punjabi': 'pan',
    'tamil': 'tam',
    'telugu': 'tel',
    'bengali': 'ben',
    'urdu': 'urd',
    'persian': 'pes',
    'pashto': 'pus',
    'swahili': 'swa',
    'amharic': 'amh',
    'yoruba': 'yor',
    'igbo': 'ibo',
    'zulu': 'zul',
    'afrikaans': 'afr',
    'quechua': 'que',
    'gujarati': 'guj',
    'marathi': 'mar',
    'kannada': 'kan',
    'malayalam': 'mal',
    'sinhala': 'sin',
    'sindhi': 'snd',
    'oriya': 'ori',
    'assamese': 'asm',
    'manipuri': 'mni',
    'bhojpuri': 'bho',
    'dogri': 'doi',
    'kashmiri': 'kas',
    'konkani': 'kok',
    'maithili': 'mai',
    'meitei': 'mni',
    'newari': 'new',
    'odia': 'ori',
    'santali': 'sat',
    'tibetan': 'bod',
    'uyghur': 'uig',
    'turkmen': 'tuk',
    'kyrgyz': 'kir',
    'tajik': 'tgk',
    'mongolian': 'mon',
    'hawaiian': 'haw',
    'maori': 'mri',
    'samoan': 'smo',
    'fijian': 'fij',
    'tongan': 'ton',
    'chamorro': 'cha',
    'carolinian': 'crk',
    'navajo': 'nav',
    'inuktitut': 'iku',
    'creole': 'cr',
    'pidgin': 'cr',
    'esperanto': 'epo',
    'interlingua': 'ina',
    'world language': 'zxx',
    'no language': 'zxx',
    'undetermined': 'zxx',
    'unknown': 'und',
  };

  // --- ISO 639-2/B to all known code variants (B + T + 639-1) ---
  var langCodeVariants = {
    'eng': ['eng', 'en'],
    'jpn': ['jpn', 'ja'],
    'kor': ['kor', 'ko'],
    'fra': ['fra', 'fre', 'fr'],
    'ger': ['ger', 'deu', 'de'],
    'spa': ['spa', 'esp', 'es'],
    'chi': ['chi', 'zho', 'zh'],
    'yue': ['yue'],
    'ita': ['ita', 'it'],
    'por': ['por', 'pt'],
    'rus': ['rus', 'ru'],
    'ara': ['ara', 'ar'],
    'hin': ['hin', 'hi'],
    'dut': ['dut', 'nld', 'nl'],
    'tur': ['tur', 'tr'],
    'pol': ['pol', 'pl'],
    'swe': ['swe', 'sv'],
    'nor': ['nor', 'no'],
    'dan': ['dan', 'da'],
    'fin': ['fin', 'fi'],
    'gre': ['gre', 'ell', 'el'],
    'heb': ['heb', 'he'],
    'tha': ['tha', 'th'],
    'vie': ['vie', 'vi'],
    'ind': ['ind', 'id'],
    'msa': ['msa', 'may', 'ms'],
    'cze': ['cze', 'ces', 'cs'],
    'hun': ['hun', 'hu'],
    'ron': ['ron', 'rum', 'ro'],
    'ukr': ['ukr', 'uk'],
    'cat': ['cat', 'ca'],
    'gsw': ['gsw'],
    'gla': ['gla'],
    'cym': ['cym', 'wel', 'cy'],
    'gle': ['gle', 'ga'],
    'eus': ['eus', 'baq', 'eu'],
    'glg': ['glg', 'gl'],
    'ice': ['ice', 'isl', 'is'],
    'lav': ['lav', 'lat', 'lv'],
    'lit': ['lit', 'lt'],
    'slk': ['slk', 'slo', 'sk'],
    'slv': ['slv', 'sl'],
    'est': ['est', 'et'],
    'hrv': ['hrv', 'hr'],
    'srp': ['srp', 'sr'],
    'bul': ['bul', 'bg'],
    'sqi': ['sqi', 'alb', 'sq'],
    'kat': ['kat', 'geo', 'ka'],
    'hye': ['hye', 'arm', 'hy'],
    'aze': ['aze', 'az'],
    'kaz': ['kaz', 'kk'],
    'uzb': ['uzb', 'uz'],
    'tgl': ['tgl', 'fil', 'tl'],
    'mya': ['mya', 'bur', 'my'],
    'khm': ['khm', 'km'],
    'lao': ['lao', 'lo'],
    'nep': ['nep', 'ne'],
    'pan': ['pan', 'pa'],
    'tam': ['tam', 'ta'],
    'tel': ['tel', 'te'],
    'ben': ['ben', 'bn'],
    'urd': ['urd', 'ur'],
    'pes': ['pes', 'fas', 'fa'],
    'pus': ['pus', 'ps'],
    'swa': ['swa', 'sw'],
    'amh': ['amh', 'am'],
    'yor': ['yor', 'yo'],
    'ibo': ['ibo', 'ig'],
    'zul': ['zul', 'zu'],
    'afr': ['afr', 'af'],
    'que': ['que', 'qu'],
    'guj': ['guj', 'gu'],
    'mar': ['mar', 'mr'],
    'kan': ['kan', 'kn'],
    'mal': ['mal', 'ml'],
    'sin': ['sin', 'si'],
    'snd': ['snd', 'sd'],
    'ori': ['ori', 'or'],
    'asm': ['asm', 'as'],
    'mni': ['mni'],
    'bho': ['bho'],
    'doi': ['doi'],
    'kas': ['kas', 'ks'],
    'kok': ['kok'],
    'mai': ['mai'],
    'new': ['new', 'nr'],
    'sat': ['sat'],
    'bod': ['bod', 'tib', 'bo'],
    'uig': ['uig', 'ug'],
    'tuk': ['tuk', 'tk'],
    'kir': ['kir', 'ky'],
    'tgk': ['tgk', 'tg'],
    'mon': ['mon', 'mn'],
    'haw': ['haw'],
    'mri': ['mri', 'mao', 'mi'],
    'smo': ['smo'],
    'fij': ['fij'],
    'ton': ['ton'],
    'cha': ['cha'],
    'crk': ['crk'],
    'nav': ['nav'],
    'iku': ['iku'],
    'epo': ['epo'],
    'ina': ['ina'],
    'zxx': ['zxx'],
    'und': ['und'],
  };

  // --- Read inputs with defaults ---
  var ffprobePath = inputs.ffprobe_path || '/opt/tdarr/Tdarr_Node/assets/app/ffmpeg/linux_x64/ffprobe';
  var targetCodec = (inputs.target_codec || 'aac').toLowerCase();
  var targetBitrate = inputs.target_bitrate || '192k';
  var targetChannels = parseInt(inputs.target_channels) || 2;
  var primaryLang = (inputs.primary_language || 'eng').toLowerCase();
  var secondaryLang = (inputs.secondary_language || 'jpn').toLowerCase();
  var useApi = (inputs.use_api_check === undefined) ? true : (inputs.use_api_check === true || inputs.use_api_check === 'true');

  response.infoLog += `Using ffprobe: ${ffprobePath}\n`;

  // --- Run ffprobe to get stream data ---
  var streams;
  try {
    var execFileSync = require('child_process').execFileSync;
    var filePath = file.file;

    if (!filePath) {
      response.infoLog += 'file.file is undefined. Skipping.\n';
      return response;
    }

    response.infoLog += `Probing: ${filePath}\n`;

    var ffprobeOutput = execFileSync(
      ffprobePath,
      ['-v', 'quiet', '-print_format', 'json', '-show_streams', filePath],
      { timeout: 30000, maxBuffer: 1024 * 1024 * 10 }
    ).toString();

    var ffprobeData = JSON.parse(ffprobeOutput);
    streams = ffprobeData.streams || [];

    if (streams.length === 0) {
      response.infoLog += 'ffprobe returned no streams. Skipping.\n';
      return response;
    }

    response.infoLog += `ffprobe: found ${streams.length} stream(s).\n`;
  } catch (err) {
    response.infoLog += `ffprobe failed: ${err.message}\n`;
    return response;
  }

  // --- Normalize stream data ---
  var audioStreams = streams.filter(s => s.codec_type === 'audio');

  if (audioStreams.length === 0) {
    response.infoLog += 'No audio streams found.\n';
    return response;
  }

  function getLang(s) {
    return ((s.tags && s.tags.language) || '').toLowerCase();
  }

  function matchesLang(s, lang) {
    var l = getLang(s);
    if (!l) return false;
    var variants = langCodeVariants[lang] || [lang];
    for (var i = 0; i < variants.length; i++) {
      if (l === variants[i] || l.startsWith(variants[i])) return true;
    }
    return false;
  }

  function pickBest(streamList) {
    if (streamList.length === 0) return null;
    return streamList.slice().sort((a, b) => {
      var aCh = parseInt(a.channels) || 0;
      var bCh = parseInt(b.channels) || 0;
      if (aCh === targetChannels && bCh !== targetChannels) return -1;
      if (bCh === targetChannels && aCh !== targetChannels) return 1;
      return (parseInt(b.bit_rate) || 0) - (parseInt(a.bit_rate) || 0);
    })[0];
  }

  // --- Debug: log all audio streams ---
  audioStreams.forEach((s, i) => {
    response.infoLog += `  Audio ${i}: lang="${getLang(s)}" codec=${s.codec_name} ch=${s.channels} br=${s.bit_rate}\n`;
  });

  // --- Determine original language via Arr API ---
  var originalLangCode = null;

  if (useApi) {
    var axios = require('axios');
    var fileName = (file.meta && file.meta.FileName) || file.file.split('/').pop().split('\\').pop();
    var fileNameEncoded = encodeURIComponent(fileName);

    // Check Radarr
    if (inputs.radarr_url && inputs.radarr_api_key) {
      try {
        var radarrProtocol = inputs.radarr_url.startsWith('http') ? '' : 'http://';
        var url = `${radarrProtocol}${inputs.radarr_url}/api/v3/parse?apikey=${inputs.radarr_api_key}&title=${fileNameEncoded}`;
        var resp = await axios.get(url, { timeout: 10000 });
        var result = resp.data && resp.data.movie;
        if (result && result.originalLanguage && result.originalLanguage.name) {
          var langName = result.originalLanguage.name.toLowerCase();
          response.infoLog += `Radarr: original language = "${result.originalLanguage.name}"\n`;
          originalLangCode = langNameToCode[langName] || null;
          if (originalLangCode) {
            response.infoLog += `Mapped to ISO code: ${originalLangCode}\n`;
          }
        } else if (result) {
          response.infoLog += 'Radarr: title found but no originalLanguage field.\n';
        }
      } catch (err) {
        var status = err.response ? err.response.status : 'N/A';
        response.infoLog += `Radarr lookup failed (HTTP ${status}).\n`;
      }
    }

    // Check Sonarr (only if Radarr didn't give a definitive answer)
    if (originalLangCode === null && inputs.sonarr_url && inputs.sonarr_api_key) {
      try {
        var sonarrProtocol = inputs.sonarr_url.startsWith('http') ? '' : 'http://';
        var url2 = `${sonarrProtocol}${inputs.sonarr_url}/api/v3/parse?apikey=${inputs.sonarr_api_key}&title=${fileNameEncoded}`;
        var resp2 = await axios.get(url2, { timeout: 10000 });
        var result2 = resp2.data && resp2.data.series;
        if (result2 && result2.originalLanguage && result2.originalLanguage.name) {
          var langName2 = result2.originalLanguage.name.toLowerCase();
          response.infoLog += `Sonarr: original language = "${result2.originalLanguage.name}"\n`;
          originalLangCode = langNameToCode[langName2] || null;
          if (originalLangCode) {
            response.infoLog += `Mapped to ISO code: ${originalLangCode}\n`;
          }
        } else if (result2) {
          response.infoLog += 'Sonarr: title found but no originalLanguage field (Sonarr v3?).\n';
        }
      } catch (err) {
        var status = err.response ? err.response.status : 'N/A';
        response.infoLog += `Sonarr lookup failed (HTTP ${status}).\n`;
      }
    }
  }

  // Determine which secondary language to keep (if any)
  var secondaryKeepLang = null;

  if (originalLangCode && originalLangCode !== primaryLang) {
    secondaryKeepLang = originalLangCode;
    response.infoLog += `Original language "${originalLangCode}" differs from primary "${primaryLang}" — keeping both.\n`;
  } else if (originalLangCode === null) {
    var heuristicStreams = audioStreams.filter(s => matchesLang(s, secondaryLang));
    if (heuristicStreams.length > 0) {
      secondaryKeepLang = secondaryLang;
      response.infoLog += `API unavailable — heuristic detected ${secondaryLang} track, keeping it.\n`;
    }
  }

  // --- Determine which tracks to keep ---
  var keepStreams = [];
  var primaryTarget;

  // Strategy 1: explicit language match
  var primaryStreams = audioStreams.filter(s => matchesLang(s, primaryLang));
  primaryTarget = pickBest(primaryStreams);

  // Strategy 2: if API told us the original language, the non-original track is likely English
  if (!primaryTarget && originalLangCode && originalLangCode !== primaryLang) {
    var nonOriginal = audioStreams.filter(s => !matchesLang(s, originalLangCode));
    primaryTarget = pickBest(nonOriginal);
    if (primaryTarget) {
      response.infoLog += `No tagged ${primaryLang} track — using non-${originalLangCode} track as primary (inferred).\n`;
    }
  }

  // Strategy 3: prefer untagged/unknown over secondary-language tracks
  if (!primaryTarget) {
    var candidates = audioStreams.filter(s => {
      var l = getLang(s);
      return !l || l === 'und' || (!matchesLang(s, secondaryLang) && !matchesLang(s, primaryLang));
    });
    primaryTarget = pickBest(candidates.length ? candidates : audioStreams);
    if (primaryTarget) {
      response.infoLog += `No ${primaryLang} track found, using best fallback as primary.\n`;
    }
  }

  // Last resort
  if (!primaryTarget) {
    primaryTarget = audioStreams[0];
    response.infoLog += `No ${primaryLang} track found, using first available as primary.\n`;
  }

  keepStreams.push({ stream: primaryTarget, index: streams.indexOf(primaryTarget) });

  // Secondary track
  if (secondaryKeepLang) {
    var secStreams = audioStreams.filter(s => matchesLang(s, secondaryKeepLang));
    var secTarget = pickBest(secStreams);
    if (secTarget && streams.indexOf(secTarget) !== keepStreams[0].index) {
      keepStreams.push({ stream: secTarget, index: streams.indexOf(secTarget) });
      response.infoLog += `Keeping secondary track: ${getLang(secTarget) || 'und'} (stream ${keepStreams[keepStreams.length - 1].index})\n`;
    }
  }

  // --- Identify and tag untagged streams ---
  var metadataArgs = [];

  if (secondaryKeepLang && secondaryKeepLang !== primaryLang && keepStreams.length > 1) {
    var untagged = keepStreams.filter(k => {
      var l = getLang(k.stream);
      return !l || l === 'und';
    });

    if (untagged.length >= 1) {
      var best = untagged.slice().sort((a, b) => {
        var aCh = parseInt(a.stream.channels) || 0;
        var bCh = parseInt(b.stream.channels) || 0;
        if (aCh === targetChannels && bCh !== targetChannels) return -1;
        if (bCh === targetChannels && aCh !== targetChannels) return 1;
        return (parseInt(b.stream.bit_rate) || 0) - (parseInt(a.stream.bit_rate) || 0);
      })[0];

      var outputIdx = keepStreams.indexOf(best);
      metadataArgs.push(`-metadata:s:a:${outputIdx} language=${secondaryKeepLang}`);
      response.infoLog += `Tagging best untagged stream (output audio ${outputIdx}) as "${secondaryKeepLang}".\n`;
    }
  }

  if (!secondaryKeepLang && metadataArgs.length === 0) {
    var primaryIsUntagged = !getLang(primaryTarget) || getLang(primaryTarget) === 'und';
    if (primaryIsUntagged) {
      metadataArgs.push(`-metadata:s:a:0 language=${primaryLang}`);
      response.infoLog += `Primary stream untagged — tagging as "${primaryLang}".\n`;
    }
  }

  // --- Single pass: check compliance + build audio codec args ---
  var allGood = audioStreams.length === keepStreams.length && metadataArgs.length === 0;
  var needsTranscode = false;
  var audioArgs = [];

  keepStreams.forEach(function(k, i) {
    var s = k.stream;
    var codec = (s.codec_name || '').toLowerCase();
    var ch = parseInt(s.channels) || 0;
    var matches = (codec === targetCodec && ch === targetChannels);

    if (!matches) {
      allGood = false;
      needsTranscode = true;
      audioArgs.push('-c:a:' + i + ' ' + targetCodec + ' -ac ' + targetChannels + ' -b:a ' + targetBitrate);
      response.infoLog += `Stream ${k.index} (${getLang(s) || 'und'}): transcoding ${codec} ${ch}ch -> ${targetCodec} ${targetChannels}ch.\n`;
    } else {
      audioArgs.push('-c:a:' + i + ' copy');
    }
  });

  if (allGood) {
    response.infoLog += 'All kept tracks already meet target specs, no extras, no re-tagging needed. No action.\n';
    return response;
  }

  if (!needsTranscode) {
    response.infoLog += 'All kept tracks already meet target specs, copying.\n';
  }

  // --- Build maps in ONE pass over streams ---
  var maps = [];
  streams.forEach(function(s, i) {
    if (s.codec_type === 'video' || s.codec_type === 'subtitle' || s.codec_type === 'data' || s.codec_type === 'attached_pic') {
      maps.push('-map 0:' + i);
    }
  });
  keepStreams.forEach(function(k) {
    maps.push('-map 0:' + k.index);
  });

  // --- Assemble final args ---
  var parts = ['<io>'].concat(maps, ['-c:v copy', '-c:s copy', '-map_metadata 0']);
  parts = parts.concat(audioArgs);

  if (metadataArgs.length > 0) {
    parts = parts.concat(metadataArgs);
  }

  response.preset = parts.join(' ');
  response.processFile = true;
  response.reQueueAfter = true;
  response.infoLog += `FFmpeg args: ${response.preset}\n`;

  return response;
};