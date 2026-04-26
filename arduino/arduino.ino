// Definim pinii senzorului de culoare TCS3200
const int S0 = 2;
const int S1 = 3;
const int S2 = 4;
const int S3 = 5;
const int signal = 6;

const int waterPin = A0;
const int waterThreshold = 100;

unsigned long redPulse;
unsigned long greenPulse;
unsigned long bluePulse;

int redRGB;
int greenRGB;
int blueRGB;

bool phSentThisSession = false;

struct TargetColor {
  float ph;
  int r;
  int g;
  int b;
};

// Tabel calibrat pe valorile REALE ale senzorului tau
// La pH 6.5-7.0 ai masurat R=141, G=132, B=173
// => pH 7.0 = R=137, G=132, B=181 (extrapolat)
// Restul interpolat liniar pastrand tendinta reala:
// pe masura ce pH creste: R scade usor, G stabil, B creste 
TargetColor phTargets[] = {
  {4.0, 185, 141,  132},
  {4.4, 179, 139,  136},
  {4.7, 175, 138,  139},
  {5.0, 170, 137,  143},
  {5.3, 165, 135, 147},
  {5.5, 161, 134, 150},
  {5.8, 157, 133, 154},
  {6.1, 152, 132, 158},
  {6.5, 145, 132, 165},
  {7.0, 120, 118, 141}
};

const int numTargets = 10;

// Normalizeaza un canal fata de suma totala (elimina efectul luminozitatii)
float normalize(int val, int r, int g, int b) {
  int total = r + g + b;
  if (total == 0) return 0;
  return (float)val / (float)total;
}

float getCalculatedPH(int r, int g, int b) {
  // Normalizam inputul
  float rN = normalize(r, r, g, b);
  float gN = normalize(g, r, g, b);
  float bN = normalize(b, r, g, b);

  // Calculam scorul pentru fiecare entry din tabel
  // folosind distanta euclidiana pe valorile normalizate
  float bestDist  = 1e9;
  float secondDist = 1e9;
  int bestIdx = 0;
  int secondIdx = -1;

  for (int i = 0; i < numTargets; i++) {
    int tr = phTargets[i].r;
    int tg = phTargets[i].g;
    int tb = phTargets[i].b;

    float trN = normalize(tr, tr, tg, tb);
    float tgN = normalize(tg, tr, tg, tb);
    float tbN = normalize(tb, tr, tg, tb);

    float dist = sqrt(
      (rN - trN) * (rN - trN) +
      (gN - tgN) * (gN - tgN) +
      (bN - tbN) * (bN - tbN)
    );

    if (dist < bestDist) {
      secondDist = bestDist;
      secondIdx  = bestIdx;
      bestDist   = dist;
      bestIdx    = i;
    } else if (dist < secondDist) {
      secondDist = dist;
      secondIdx  = i;
    }
  }

  // Daca cel mai bun match e prea departe => culoare necunoscuta
  // Pragul 0.15 pe distanta normalizata e generos dar nu prea permisiv
  if (bestDist > 0.15f) {
    return -1.0;
  }

  // Interpolare ponderata invers proportional cu distanta
  // => cu cat esti mai aproape de un punct, cu atat conteaza mai mult
  if (secondIdx == -1 || secondDist < 0.0001f) {
    return phTargets[bestIdx].ph;
  }

  float w1 = 1.0f / (bestDist   + 0.0001f);
  float w2 = 1.0f / (secondDist + 0.0001f);

  float finalPH = (phTargets[bestIdx].ph * w1 + phTargets[secondIdx].ph * w2) / (w1 + w2);

  // Clamp la intervalul valid al tabelului
  finalPH = constrain(finalPH, phTargets[0].ph, phTargets[numTargets - 1].ph);

  return finalPH;
}

void setup() {
  pinMode(S0, OUTPUT);
  pinMode(S1, OUTPUT);
  pinMode(S2, OUTPUT);
  pinMode(S3, OUTPUT);
  pinMode(signal, INPUT);
  pinMode(waterPin, INPUT);

  digitalWrite(S0, HIGH);
  digitalWrite(S1, LOW);

  Serial.begin(9600);
  Serial.println("Sistem pornit. Astept sa detectez apa...");
}

void loop() {
  int waterLevel = analogRead(waterPin);

  if (waterLevel > waterThreshold) {
    if (!phSentThisSession) {

      // Citim senzorul de culoare
      digitalWrite(S2, LOW);
      digitalWrite(S3, LOW);
      redPulse = pulseIn(signal, HIGH);

      digitalWrite(S2, HIGH);
      digitalWrite(S3, HIGH);
      greenPulse = pulseIn(signal, HIGH);

      digitalWrite(S2, LOW);
      digitalWrite(S3, HIGH);
      bluePulse = pulseIn(signal, HIGH);

      redRGB   = constrain(map(redPulse,   120, 10, 0, 255), 0, 255);
      greenRGB = constrain(map(greenPulse, 120, 10, 0, 255), 0, 255);
      blueRGB  = constrain(map(bluePulse,  120, 10, 0, 255), 0, 255);

      float detectedPH = getCalculatedPH(redRGB, greenRGB, blueRGB);

      Serial.println("--- Citire noua ---");
      Serial.print("Valoare senzor apa: ");
      Serial.println(waterLevel);
      Serial.print("RGB: R=");
      Serial.print(redRGB);
      Serial.print(" G=");
      Serial.print(greenRGB);
      Serial.print(" B=");
      Serial.println(blueRGB);
      Serial.print("pH Calculat: ");

      if (detectedPH == -1.0) {
        Serial.println("Culoare necunoscuta");
      } else {
        Serial.println(detectedPH, 1);
      }

      phSentThisSession = true;
    }

    delay(500);

  } else {
    if (phSentThisSession) {
      Serial.println("Senzor uscat. Astept 5 secunde inainte de urmatoarea masurare...");
      delay(5000);
      phSentThisSession = false;
      Serial.println("Gata. Astept sa detectez apa...");
    } else {
      delay(500);
    }
  }
}