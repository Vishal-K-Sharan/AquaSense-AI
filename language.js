const lines = `tomato|Tomato|टमाटर|ಟೊಮೇಟೊ
loam|Loam|दोमट मिट्टी|ಗೋಡು ಮಣ್ಣು
tagline|Smart field monitoring|स्मार्ट खेत निगरानी|ಸ್ಮಾರ್ಟ್ ಹೊಲ ಮೇಲ್ವಿಚಾರಣೆ
measurements|Field conditions|खेत की स्थिति|ಹೊಲದ ಸ್ಥಿತಿಗಳು
sensorAndForecast|Sensors & rain forecast|सेंसर और वर्षा पूर्वानुमान|ಸಂವೇದಕಗಳು ಮತ್ತು ಮಳೆ ಮುನ್ಸೂಚನೆ
fieldSensor|Field sensor|खेत का सेंसर|ಹೊಲದ ಸಂವೇದಕ
demoUpdating|Updates every 6.5 s|हर 6.5 सेकंड में अपडेट|ಪ್ರತಿ 6.5 ಸೆಕೆಂಡಿಗೆ ನವೀಕರಣ
pumpState|Simulated pump status|काल्पनिक पंप स्थिति|ಮಾದರಿ ಪಂಪ್ ಸ್ಥಿತಿ
nextHours|3-hour intervals|3 घंटे के अंतराल|3 ಗಂಟೆಗಳ ಅಂತರ
prototype|Irrigation decision-support prototype|सिंचाई निर्णय सहायता प्रोटोटाइप|ನೀರಾವರಿ ನಿರ್ಧಾರ ಸಹಾಯದ ಮಾದರಿ
Clear|Clear sky|साफ़ आसमान|ಸ್ವಚ್ಛ ಆಕಾಶ
Clouds|Cloudy|बादल|ಮೋಡ
Rain|Rain|बारिश|ಮಳೆ
Drizzle|Drizzle|बूंदाबांदी|ತುಂತುರು ಮಳೆ
Thunderstorm|Thunderstorm|गरज के साथ बारिश|ಗುಡುಗು ಸಹಿತ ಮಳೆ
Snow|Snow|बर्फ़बारी|ಹಿಮಪಾತ
Mist|Mist|धुंध|ಮಂಜು
unknown|Condition unavailable|मौसम का विवरण उपलब्ध नहीं|ಸ್ಥಿತಿ ಲಭ್ಯವಿಲ್ಲ
connections|Connections|कनेक्शन|ಸಂಪರ್ಕಗಳು
setup|Set these variables in the server .env and restart Node. Use a read key only for private channels.|सर्वर की .env फ़ाइल में ये मान भरें और Node फिर चलाएँ। निजी चैनल के लिए रीड कुंजी दें।|ಸರ್ವರ್ .env ನಲ್ಲಿ ಈ ಮೌಲ್ಯಗಳನ್ನು ನೀಡಿ Node ಮರುಪ್ರಾರಂಭಿಸಿ. ಖಾಸಗಿ ಚಾನಲ್‌ಗೆ ರೀಡ್ ಕೀ ನೀಡಿ.
standalone|Offline demo. For Live, run npm start and open localhost:3000.|ऑफ़लाइन डेमो। लाइव के लिए npm start चलाकर localhost:3000 खोलें।|ಆಫ್‌ಲೈನ್ ಡೆಮೊ. ಲೈವ್‌ಗಾಗಿ npm start ಚಲಾಯಿಸಿ localhost:3000 ತೆರೆಯಿರಿ.
paused|Paused|रुका है|ವಿರಾಮ
pause|Pause demo|डेमो रोकें|ಡೆಮೊ ನಿಲ್ಲಿಸಿ
resume|Resume demo|डेमो चलाएँ|ಡೆಮೊ ಮುಂದುವರಿಸಿ
checked|Last check|अंतिम जाँच|ಕೊನೆಯ ಪರಿಶೀಲನೆ
setfield|Set crop and soil|फसल और मिट्टी चुनें|ಬೆಳೆ ಮತ್ತು ಮಣ್ಣು ಹೊಂದಿಸಿ
denied|Check access key|API कुंजी जाँचें|API ಕೀ ಪರಿಶೀಲಿಸಿ
quota|Request limit reached|अनुरोध सीमा पूरी हुई|ವಿನಂತಿ ಮಿತಿ ತಲುಪಿದೆ
notfound|Check city or channel|शहर या चैनल जाँचें|ನಗರ ಅಥವಾ ಚಾನಲ್ ಪರಿಶೀಲಿಸಿ
adc|Raw soil ADC|मिट्टी का कच्चा ADC|ಮಣ್ಣಿನ ಮೂಲ ADC
demo|Demo|डेमो|ಡೆಮೊ
live|Live|लाइव|ಲೈವ್
title|Field overview|खेत की जानकारी|ಹೊಲದ ಮಾಹಿತಿ
sim|Simulated data|काल्पनिक आँकड़े|ಮಾದರಿ ಮಾಹಿತಿ
dry|Dry soil|सूखी मिट्टी|ಒಣ ಮಣ್ಣು
wet|After rainfall|बारिश के बाद|ಮಳೆಯ ನಂತರ
healthy|Healthy field|पर्याप्त नमी|ಸಾಕಷ್ಟು ತೇವ
cloudy|Dry + rain likely|सूखी मिट्टी और बारिश की संभावना|ಒಣ ಮಣ್ಣು ಮತ್ತು ಮಳೆ ಸಾಧ್ಯತೆ
fault|Sensor failure|सेंसर खराब|ಸಂವೇದಕ ದೋಷ
water|Irrigate|सिंचाई करें|ನೀರು ಹಾಯಿಸಿ
rain|Don’t irrigate|सिंचाई न करें|ನೀರು ಹಾಯಿಸಬೇಡಿ
enough|Don’t irrigate|सिंचाई न करें|ನೀರು ಹಾಯಿಸಬೇಡಿ
hold|Advice paused|सलाह रुकी है|ಸಲಹೆ ಸ್ಥಗಿತ
reason|Check readings and forecast before deciding.|निर्णय से पहले सेंसर व पूर्वानुमान जाँचें।|ನಿರ್ಧಾರಕ್ಕೆ ಮುನ್ನ ಮಾಪನ ಮತ್ತು ಮುನ್ಸೂಚನೆ ಪರಿಶೀಲಿಸಿ.
low|Soil is dry|मिट्टी सूखी है|ಮಣ್ಣು ಒಣಗಿದೆ
good|Enough moisture|पर्याप्त नमी|ಸಾಕಷ್ಟು ತೇವವಿದೆ
likely|Rain likely|बारिश संभव है|ಮಳೆ ಸಾಧ್ಯತೆ ಹೆಚ್ಚು
unlikely|Low chance of rain|बारिश की संभावना कम है|ಮಳೆ ಸಾಧ್ಯತೆ ಕಡಿಮೆ
advice|Irrigation advice|सिंचाई की सलाह|ನೀರಾವರಿ ಸಲಹೆ
settings|Field settings|खेत की सेटिंग|ಹೊಲದ ಸೆಟ್ಟಿಂಗ್
crop|Crop|फसल|ಬೆಳೆ
type|Soil type|मिट्टी का प्रकार|ಮಣ್ಣಿನ ವಿಧ
soil|Soil moisture|मिट्टी की नमी|ಮಣ್ಣಿನ ತೇವ
temp|Field temperature|खेत का तापमान|ಹೊಲದ ತಾಪಮಾನ
humidity|Field humidity|खेत की आर्द्रता|ಹೊಲದ ಆರ್ದ್ರತೆ
pop|Rain chance|बारिश की संभावना|ಮಳೆ ಸಾಧ್ಯತೆ
illustration|Illustrative limits. Calibrate for your crop and soil.|उदाहरण की सीमाएँ। फसल और मिट्टी के अनुसार बदलें।|ಮಾದರಿ ಮಿತಿಗಳು. ಬೆಳೆ ಮತ್ತು ಮಣ್ಣಿಗೆ ಹೊಂದಿಸಿ.
save|Save|सहेजें|ಉಳಿಸಿ
reset|Reset|रीसेट|ಮರುಹೊಂದಿಸಿ
close|Close|बंद करें|ಮುಚ್ಚಿ
history|Sensor history|सेंसर इतिहास|ಸಂವೇದಕ ಇತಿಹಾಸ
readings|View readings|आँकड़े देखें|ಮಾಪನ ನೋಡಿ
weather|Local weather|स्थानीय मौसम|ಸ್ಥಳೀಯ ಹವಾಮಾನ
air|Humidity|आर्द्रता|ಆರ್ದ್ರತೆ
wind|Wind|हवा|ಗಾಳಿ
forecast|Rain forecast|बारिश का पूर्वानुमान|ಮಳೆ ಮುನ್ಸೂಚನೆ
pump|Pump simulator|पंप सिमुलेटर|ಪಂಪ್ ಮಾದರಿ
notice|Simulation only. No pump connected.|केवल अभ्यास। पंप नहीं जुड़ा है।|ಮಾದರಿ ಮಾತ್ರ. ಪಂಪ್ ಸಂಪರ್ಕವಿಲ್ಲ.
auto|Automatic|स्वचालित|ಸ್ವಯಂಚಾಲಿತ
manual|Manual|मैनुअल|ಹಸ್ತಚಾಲಿತ
on|Running|चालू|ಚಾಲನೆಯಲ್ಲಿದೆ
off|Stopped|बंद|ನಿಂತಿದೆ
start|Start|चालू करें|ಆರಂಭಿಸಿ
stop|Stop|रोकें|ನಿಲ್ಲಿಸಿ
ok|Connected|जुड़ा है|ಸಂಪರ್ಕವಿದೆ
stale|Out of date|पुराने आँकड़े|ಹಳೆಯ ಮಾಹಿತಿ
invalid|Invalid reading|गलत आँकड़े|ಅಮಾನ್ಯ ಮಾಪನ
config|Setup required|सेटअप आवश्यक|ಸಂರಚನೆ ಅಗತ್ಯ
missing|No data|आँकड़े नहीं हैं|ಮಾಹಿತಿ ಇಲ್ಲ
offline|Unavailable|अनुपलब्ध|ಲಭ್ಯವಿಲ್ಲ
loading|Checking|जाँच जारी|ಪರಿಶೀಲನೆ
refresh|Refresh|फिर जाँचें|ನವೀಕರಿಸಿ
alerts|Field alerts|खेत की चेतावनी|ಹೊಲದ ಎಚ್ಚರಿಕೆ
clear|No alerts|कोई चेतावनी नहीं|ಎಚ್ಚರಿಕೆ ಇಲ್ಲ
limit|Limit|सीमा|ಮಿತಿ
time|Time|समय|ಸಮಯ
scene|Scenario|स्थिति|ಸನ್ನಿವೇಶ
rule|Both values must be below the limits to irrigate.|सिंचाई के लिए दोनों मान सीमा से कम होने चाहिए।|ನೀರು ಹಾಯಿಸಲು ಎರಡೂ ಮೌಲ್ಯಗಳು ಮಿತಿಗಿಂತ ಕಡಿಮೆ ಇರಬೇಕು.
review|Check the field before watering.|सिंचाई से पहले खेत जाँचें।|ನೀರು ಹಾಯಿಸುವ ಮೊದಲು ಹೊಲ ಪರಿಶೀಲಿಸಿ.`;
export function translator(lang) {
  const dict = Object.fromEntries(
    lines.split("\n").map((s) => {
      const a = s.split("|");
      return [a[0], a[lang + 1]];
    }),
  );
  return (k) => dict[k] || k;
}
