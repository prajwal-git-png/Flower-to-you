export type LanguageEntry = readonly [language: string, phrase: string];

export const LANGUAGES: readonly LanguageEntry[] = [
  ['English', 'I love you'],
  ['Spanish', 'Te amo'],
  ['French', 'Je t’aime'],
  ['German', 'Ich liebe dich'],
  ['Italian', 'Ti amo'],
  ['Portuguese', 'Eu te amo'],
  ['Dutch', 'Ik hou van jou'],
  ['Swedish', 'Jag älskar dig'],
  ['Norwegian', 'Jeg elsker deg'],
  ['Danish', 'Jeg elsker dig'],
  ['Icelandic', 'Ég elska þig'],
  ['Finnish', 'Rakastan sinua'],
  ['Estonian', 'Ma armastan sind'],
  ['Latvian', 'Es tevi mīlu'],
  ['Lithuanian', 'Aš tave myliu'],
  ['Polish', 'Kocham cię'],
  ['Czech', 'Miluji tě'],
  ['Slovak', 'Ľúbim ťa'],
  ['Slovene', 'Ljubim te'],
  ['Croatian', 'Volim te'],
  ['Hungarian', 'Szeretlek'],
  ['Romanian', 'Te iubesc'],
  ['Albanian', 'Të dua'],
  ['Greek', 'Σ’ αγαπώ'],
  ['Russian', 'Я тебя люблю'],
  ['Ukrainian', 'Я тебе кохаю'],
  ['Bulgarian', 'Обичам те'],
  ['Turkish', 'Seni seviyorum'],
  ['Armenian', 'Ես սիրում եմ քեզ'],
  ['Georgian', 'მიყვარხარ'],
  ['Hebrew', 'אני אוהב אותך'],
  ['Arabic', 'أحبك'],
  ['Persian', 'دوستت دارم'],
  ['Urdu', 'مجھے تم سے محبت ہے'],
  ['Hindi', 'मुझे तुमसे प्यार है'],
  ['Marathi', 'माझं तुझ्यावर प्रेम आहे'],
  ['Nepali', 'म तिमीलाई माया गर्छु'],
  ['Bengali', 'আমি তোমাকে ভালোবাসি'],
  ['Punjabi', 'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ'],
  ['Gujarati', 'હું તને પ્રેમ કરું છું'],
  ['Tamil', 'நான் உன்னைக் காதலிக்கிறேன்'],
  ['Telugu', 'నేను నిన్ను ప్రేమిస్తున్నాను'],
  ['Kannada', 'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ'],
  ['Malayalam', 'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു'],
  ['Sinhala', 'මම ඔයාට ආදරෙයි'],
  ['Thai', 'ฉันรักคุณ'],
  ['Chinese', '我爱你'],
  ['Japanese', '愛してる'],
  ['Korean', '사랑해'],
  ['Vietnamese', 'Anh yêu em'],
  ['Indonesian', 'Aku cinta kamu'],
  ['Filipino', 'Mahal kita'],
  ['Swahili', 'Nakupenda'],
  ['Zulu', 'Ngiyakuthanda'],
  ['Afrikaans', 'Ek is lief vir jou'],
  ['Welsh', 'Rwy’n dy garu di'],
  ['Irish', 'Tá grá agam duit'],
  ['Hawaiian', 'Aloha au iā ʻoe'],
  ['Esperanto', 'Mi amas vin'],
  ['Catalan', 'T’estimo'],
  ['Basque', 'Maite zaitut'],
];

export type WarmToneId = 'amber' | 'sepia' | 'ember';

export interface WarmTonePreset {
  id: WarmToneId;
  label: string;
  shadow: readonly [number, number, number];
  highlight: readonly [number, number, number];
  gamma: readonly [number, number, number];
  colorShift: readonly [number, number, number];
  swatch: string;
}

export const WARM_TONE_PRESETS: readonly WarmTonePreset[] = [
  {
    id: 'amber',
    label: 'Amber',
    shadow: [22, 12, 6],
    highlight: [255, 228, 178],
    gamma: [0.88, 1.0, 1.3],
    colorShift: [18, 8, -10],
    swatch: '#d9a45b',
  },
  {
    id: 'sepia',
    label: 'Sepia',
    shadow: [20, 14, 9],
    highlight: [248, 226, 194],
    gamma: [0.92, 1.0, 1.18],
    colorShift: [12, 6, -6],
    swatch: '#c8a982',
  },
  {
    id: 'ember',
    label: 'Ember',
    shadow: [24, 9, 5],
    highlight: [255, 208, 152],
    gamma: [0.82, 1.06, 1.44],
    colorShift: [24, 4, -14],
    swatch: '#d47c4a',
  },
];

export const NAME_PROMPTS: readonly string[] = [
  'Clara',
  'Always you',
  'My favorite person',
  'Aarav',
  'Forever & a day',
];

export const LYRIC_PROMPTS: readonly string[] = [
  'You feel like golden hour\nEvery quiet room turns warm',
  'In sixty-one tongues\nStill only your name',
  'Hold still in the light\nLet the words keep you close',
];
