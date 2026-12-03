// Multi-language texts shown by the code (the manifest holds its own). Gladys
// picks the user's language and falls back to `en`.

export const LEVELS = ['off', 'humidity_protection', 'reduced', 'nominal', 'intensive'];

export const LEVEL_LABELS = {
  off: { en: 'Off', fr: 'Arrêt', de: 'Aus', es: 'Apagado' },
  humidity_protection: {
    en: 'Humidity protection',
    fr: "Protection contre l'humidité",
    de: 'Feuchteschutz',
    es: 'Protección contra la humedad',
  },
  reduced: { en: 'Reduced', fr: 'Réduite', de: 'Reduziert', es: 'Reducida' },
  nominal: { en: 'Nominal', fr: 'Nominale', de: 'Nennlüftung', es: 'Nominal' },
  intensive: { en: 'Intensive', fr: 'Intensive', de: 'Intensiv', es: 'Intensiva' },
};

export const MODE_LABELS = [
  { en: 'Off', fr: 'Arrêt', de: 'Aus', es: 'Apagado' },
  { en: 'Manual', fr: 'Manuel', de: 'Manuell', es: 'Manual' },
  { en: 'Auto (schedule)', fr: 'Auto (horaire)', de: 'Auto (Zeit)', es: 'Auto (horario)' },
  { en: 'Auto (sensor)', fr: 'Auto (capteur)', de: 'Auto (Sensor)', es: 'Auto (sensor)' },
  { en: 'Eco supply air', fr: 'Éco air soufflé', de: 'Eco Zuluft', es: 'Eco aire de impulsión' },
  { en: 'Eco extract air', fr: 'Éco air extrait', de: 'Eco Abluft', es: 'Eco aire de extracción' },
];

export const MESSAGES = {
  notConfigured: {
    en: 'Enter the unit address in the configuration.',
    fr: "Renseignez l'adresse de l'unité dans la configuration.",
    de: 'Geben Sie die Adresse des Geräts in der Konfiguration ein.',
    es: 'Introduzca la dirección de la unidad en la configuración.',
  },
  unreachable: {
    en: 'The ventilation unit does not answer, check the address and the network.',
    fr: "La VMC ne répond pas, vérifiez l'adresse et le réseau.",
    de: 'Die Lüftung antwortet nicht, prüfen Sie Adresse und Netzwerk.',
    es: 'La ventilación no responde, compruebe la dirección y la red.',
  },
  connectionOk: {
    en: 'Connection to the ventilation unit works.',
    fr: 'La connexion à la VMC fonctionne.',
    de: 'Die Verbindung zur Lüftung funktioniert.',
    es: 'La conexión con la ventilación funciona.',
  },
  levelSet: {
    en: 'Ventilation level changed.',
    fr: 'Niveau de ventilation modifié.',
    de: 'Lüftungsstufe geändert.',
    es: 'Nivel de ventilación cambiado.',
  },
  boostSet: {
    en: 'Boost ventilation changed.',
    fr: 'Ventilation intensive modifiée.',
    de: 'Stoßlüftung geändert.',
    es: 'Ventilación de refuerzo cambiada.',
  },
};
