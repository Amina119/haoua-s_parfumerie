const MESSAGES = {
  'auth/invalid-credential': 'Adresse e-mail ou mot de passe incorrect.',
  'auth/invalid-login-credentials': 'Adresse e-mail ou mot de passe incorrect.',
  'auth/wrong-password': 'Adresse e-mail ou mot de passe incorrect.',
  'auth/user-not-found': 'Adresse e-mail ou mot de passe incorrect.',
  'auth/invalid-email': "L'adresse e-mail n'est pas valide.",
  'auth/missing-password': 'Veuillez saisir votre mot de passe.',
  'auth/user-disabled': 'Ce compte a été désactivé.',
  'auth/too-many-requests':
    'Trop de tentatives. Veuillez patienter quelques minutes avant de réessayer.',
  'auth/network-request-failed':
    'Pas de connexion internet. La première connexion nécessite internet.',
  'auth/internal-error': 'Erreur interne. Veuillez réessayer.',
  'auth/invalid-api-key': "Configuration Firebase invalide (clé d'API).",
  'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
    "Configuration Firebase invalide (clé d'API).",
  'auth/operation-not-allowed':
    "La connexion par e-mail n'est pas activée dans le projet Firebase.",
};

/**
 * Converts a Firebase Auth error (or code) to a French user-facing message.
 * @param {unknown} error
 * @returns {string}
 */
export function authErrorMessage(error) {
  const code =
    typeof error === 'string' ? error : /** @type {{code?: string}} */ (error ?? {}).code;
  return (code && MESSAGES[code]) || 'Une erreur est survenue. Veuillez réessayer.';
}
