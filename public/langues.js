'use strict';
/* Langues de l'appli opérateur : français (langue d'origine), anglais, hindi.
   PrestartLangue.t('Texte en français', { n: 3 }) → le texte dans la langue choisie sur le téléphone.
   Les valeurs enregistrées dans les fiches (choix, options, résultats) restent en français : seul l'affichage
   change, l'espace chef, l'impression et la plateforme lisent donc les fiches comme avant.
   Pour ajouter une langue : une colonne de plus dans TEXTES, et une ligne dans LANGUES, LOCALES et VOIX. */
(() => {
  const LANGUES = [['fr', 'Français'], ['en', 'English'], ['hi', 'हिन्दी']];
  const LOCALES = { fr: 'fr-FR', en: 'en-GB', hi: 'hi-IN' };
  const VOIX = { fr: 'fr-FR', en: 'en-GB', hi: 'hi-IN' };

  // [français, anglais, hindi]
  const TEXTES = [
    // ---------------------------------------------------------------- appli
    ['Abonnement suspendu.', 'Subscription suspended.', 'सदस्यता निलंबित है।'],
    ['Abonnement terminé.', 'Subscription ended.', 'सदस्यता समाप्त हो गई है।'],
    ['Accueil', 'Home', 'होम'],
    ['Activation impossible.', 'Activation failed.', 'सक्रियण नहीं हो सका।'],
    ['Activer', 'Turn on', 'चालू करें'],
    ['Activer ce téléphone', 'Activate this phone', 'यह फ़ोन सक्रिय करें'],
    ['Activé : un point par écran, gros boutons, consignes lues à voix haute.', 'On: one check per screen, big buttons, instructions read aloud.', 'चालू: हर स्क्रीन पर एक जाँच, बड़े बटन, निर्देश बोलकर सुनाए जाते हैं।'],
    ['Ajouter une photo', 'Add a photo', 'फ़ोटो जोड़ें'],
    ['Appelle ton chef avant de démarrer.', 'Call your supervisor before starting.', 'शुरू करने से पहले अपने सुपरवाइज़र को बुलाओ।'],
    ['Apte', 'Fit', 'उपयुक्त'],
    ['Apte sous réserve', 'Fit with reservation', 'शर्त के साथ उपयुक्त'],
    ['Attention, point important.', 'Warning, important check.', 'ध्यान दो, ज़रूरी जाँच।'],
    ['Aucun engin', 'No machine', 'कोई मशीन नहीं'],
    ['Aucun engin enregistré pour ce type', 'No machine registered for this type', 'इस प्रकार की कोई मशीन दर्ज नहीं है'],
    ['Aucune fiche envoyée pour l’instant.', 'No checklist sent yet.', 'अभी तक कोई चेकलिस्ट नहीं भेजी गई।'],
    ['Avancement', 'Progress', 'प्रगति'],
    ['BON', 'GOOD', 'ठीक है'],
    ['Bonjour {n}.', 'Hello {n}.', 'नमस्ते {n}।'],
    ['Brouillon repris.', 'Draft restored.', 'अधूरी चेकलिस्ट वापस खोली गई।'],
    ['CORRIGER', 'CHANGE', 'बदलें'],
    ['Ce chiffre n’est pas bon. Efface et recommence.', 'This number is not right. Delete it and try again.', 'यह अंक सही नहीं है। मिटाकर फिर से लिखो।'],
    ['Ce n’est pas moi', 'This is not me', 'यह मैं नहीं हूँ'],
    ['Ce téléphone est déjà activé pour {e} ({s}). Activez-le ici pour le passer sur ce site.', 'This phone is already activated for {e} ({s}). Activate it here to move it to this site.', 'यह फ़ोन पहले से {e} ({s}) के लिए सक्रिय है। इसे इस साइट पर लाने के लिए यहाँ सक्रिय करें।'],
    ['Ce téléphone n’est plus activé : demandez un nouveau code à votre chef. Les fiches en attente sont gardées.', 'This phone is no longer activated: ask your supervisor for a new code. Checklists waiting to be sent are kept.', 'यह फ़ोन अब सक्रिय नहीं है: अपने सुपरवाइज़र से नया कोड माँगें। भेजने के लिए बाकी चेकलिस्ट सुरक्षित हैं।'],
    ['Chaque téléphone activé compte dans l’abonnement de l’entreprise.', 'Each activated phone counts in the company’s subscription.', 'हर सक्रिय फ़ोन कंपनी की सदस्यता में गिना जाता है।'],
    ['Choisir l’engin…', 'Choose the machine…', 'मशीन चुनें…'],
    ['Choisis la méthode de forage.', 'Choose the drilling method.', 'ड्रिलिंग का तरीका चुनो।'],
    ['Choisis ton engin', 'Choose your machine', 'अपनी मशीन चुनो'],
    ['Choisis ton engin.', 'Choose your machine.', 'अपनी मशीन चुनो।'],
    ['Code du site lu sur l’affiche. Il n’est demandé qu’une fois sur ce téléphone.', 'Site code read from the poster. It is only asked once on this phone.', 'साइट का कोड पोस्टर से पढ़ लिया गया। यह इस फ़ोन पर सिर्फ़ एक बार माँगा जाता है।'],
    ['Code à 6 chiffres', '6-digit code', '6 अंकों का कोड'],
    ['Commentaires', 'Comments', 'टिप्पणियाँ'],
    ['Conforme', 'OK', 'सही'],
    ['Contactez GOOD ENGINEERS. En attendant, utilisez les fiches papier.', 'Contact GOOD ENGINEERS. Meanwhile, use the paper checklists.', 'GOOD ENGINEERS से संपर्क करें। तब तक काग़ज़ की चेकलिस्ट इस्तेमाल करें।'],
    ['C’EST MOI', 'IT’S ME', 'यह मैं हूँ'],
    ['C’est bon ?', 'Is it good?', 'क्या यह ठीक है?'],
    ['C’est bon. Tu peux démarrer.', 'All good. You can start.', 'सब ठीक है। तुम शुरू कर सकते हो।'],
    ['C’est bon. Tu peux démarrer. Signe avec ton doigt dans le cadre, puis appuie sur envoyer.', 'All good. You can start. Sign with your finger in the box, then press send.', 'सब ठीक है। तुम शुरू कर सकते हो। बॉक्स में उँगली से हस्ताक्षर करो, फिर भेजें दबाओ।'],
    ['Danger ! Ne démarre pas. Appelle la maintenance. Signe avec ton doigt dans le cadre, puis appuie sur envoyer.', 'Danger! Do not start. Call maintenance. Sign with your finger in the box, then press send.', 'ख़तरा! मशीन शुरू मत करो। मेंटेनेंस को बुलाओ। बॉक्स में उँगली से हस्ताक्षर करो, फिर भेजें दबाओ।'],
    ['Dans Safari : bouton Partager, puis « Sur l’écran d’accueil ».', 'In Safari: Share button, then “Add to Home Screen”.', 'Safari में: शेयर बटन, फिर “होम स्क्रीन में जोड़ें”।'],
    ['Demande à ton chef d’écrire ton nom. Il faut le faire une seule fois.', 'Ask your supervisor to write your name. It is done only once.', 'अपने सुपरवाइज़र से अपना नाम लिखवाओ। यह सिर्फ़ एक बार करना है।'],
    ['Dernières fiches envoyées depuis ce téléphone', 'Last checklists sent from this phone', 'इस फ़ोन से भेजी गई पिछली चेकलिस्ट'],
    ['Défaut constaté (facultatif)…', 'Defect found (optional)…', 'मिली ख़राबी (वैकल्पिक)…'],
    ['Défauts constatés, à qui ils ont été signalés…', 'Defects found, who they were reported to…', 'मिली ख़राबियाँ, किसे बताई गईं…'],
    ['Déjà {n} point critique non conforme : l’engin ne pourra pas démarrer.', 'Already {n} critical check not OK: the machine will not be allowed to start.', 'पहले ही {n} ज़रूरी जाँच ठीक नहीं: मशीन शुरू नहीं हो पाएगी।'],
    ['Démarrage autorisé.', 'Start allowed.', 'शुरू करने की अनुमति है।'],
    ['Démarrage seulement avec l’accord du superviseur.', 'Start only with the supervisor’s approval.', 'सुपरवाइज़र की अनुमति से ही शुरू करें।'],
    ['Désactiver', 'Turn off', 'बंद करें'],
    ['ENVOYER', 'SEND', 'भेजें'],
    ['Effacer', 'Clear', 'मिटाएँ'],
    ['Effacer la signature', 'Clear the signature', 'हस्ताक्षर मिटाएँ'],
    ['Effacer le dernier signe', 'Delete the last character', 'आख़िरी अंक मिटाएँ'],
    ['Elle s’ouvre ensuite comme une appli, même sans réseau.', 'It then opens like an app, even without network.', 'फिर यह ऐप की तरह खुलेगी, नेटवर्क के बिना भी।'],
    ['En attente', 'Waiting', 'भेजना बाकी'],
    ['En ligne', 'Online', 'ऑनलाइन'],
    ['Encore {n} jour d’utilisation.', '{n} day of use left.', 'इस्तेमाल के लिए {n} दिन बचा है।'],
    ['Encore {n} jours d’utilisation.', '{n} days of use left.', 'इस्तेमाल के लिए {n} दिन बचे हैं।'],
    ['Engin interdit de démarrer : consigner (cadenas + étiquette) et prévenir la maintenance.', 'The machine must not be started: lock it out (padlock + tag) and inform maintenance.', 'मशीन शुरू करना मना है: लॉक-आउट करें (ताला + टैग) और मेंटेनेंस को बताएँ।'],
    ['Envoi automatique en cours…', 'Sending automatically…', 'अपने-आप भेजा जा रहा है…'],
    ['Envoi en cours…', 'Sending…', 'भेजा जा रहा है…'],
    ['Envoi…', 'Sending…', 'भेजा जा रहा है…'],
    ['Envoyer maintenant', 'Send now', 'अभी भेजें'],
    ['Espace chef', 'Supervisor area', 'सुपरवाइज़र पेज'],
    ['Ex. Ouedraogo Issa, ou Téléphone LV-07', 'E.g. Ouedraogo Issa, or Phone LV-07', 'जैसे Ouedraogo Issa, या फ़ोन LV-07'],
    ['Ex. TRANSPORTS SAWADOGO', 'E.g. SAWADOGO TRANSPORT', 'जैसे SAWADOGO TRANSPORT'],
    ['Fiche enregistrée sur ce téléphone : elle partira automatiquement dès que le réseau revient.', 'Checklist saved on this phone: it will be sent automatically as soon as the network is back.', 'चेकलिस्ट इस फ़ोन पर सेव है: नेटवर्क आते ही अपने-आप भेज दी जाएगी।'],
    ['Fiche envoyée au chef.', 'Checklist sent to the supervisor.', 'चेकलिस्ट सुपरवाइज़र को भेज दी गई।'],
    ['Fiche envoyée au superviseur.', 'Checklist sent to the supervisor.', 'चेकलिस्ट सुपरवाइज़र को भेज दी गई।'],
    ['Fiche gardée sur le téléphone : elle partira quand le réseau revient.', 'Checklist kept on the phone: it will be sent when the network is back.', 'चेकलिस्ट फ़ोन पर रखी है: नेटवर्क आने पर भेज दी जाएगी।'],
    ['Fiche incomplète : {l}.', 'Checklist incomplete: {l}.', 'चेकलिस्ट अधूरी है: {l}।'],
    ['Garder l’activation actuelle', 'Keep the current activation', 'अभी की सक्रियता रखें'],
    ['Hors ligne', 'Offline', 'ऑफ़लाइन'],
    ['Hors ligne : les fiches partiront dès que le réseau revient.', 'Offline: checklists will be sent as soon as the network is back.', 'ऑफ़लाइन: नेटवर्क आते ही चेकलिस्ट भेज दी जाएँगी।'],
    ['Il faut du réseau pour activer le téléphone (une seule fois).', 'Network is needed to activate the phone (only once).', 'फ़ोन सक्रिय करने के लिए नेटवर्क चाहिए (सिर्फ़ एक बार)।'],
    ['Il faut d’abord écrire le nom.', 'First write the name.', 'पहले नाम लिखो।'],
    ['Il n’y a pas encore d’engin. Demande à ton chef de les enregistrer.', 'There is no machine yet. Ask your supervisor to register them.', 'अभी कोई मशीन नहीं है। अपने सुपरवाइज़र से मशीनें दर्ज करवाओ।'],
    ['Il y a un problème. Appelle ton chef avant de démarrer. Signe avec ton doigt dans le cadre, puis appuie sur envoyer.', 'There is a problem. Call your supervisor before starting. Sign with your finger in the box, then press send.', 'एक समस्या है। शुरू करने से पहले अपने सुपरवाइज़र को बुलाओ। बॉक्स में उँगली से हस्ताक्षर करो, फिर भेजें दबाओ।'],
    ['Impossible d’enregistrer la fiche sur ce téléphone (stockage plein ou bloqué).', 'Cannot save the checklist on this phone (storage full or blocked).', 'इस फ़ोन पर चेकलिस्ट सेव नहीं हो सकी (स्टोरेज भरा है या बंद है)।'],
    ['Impossible d’enregistrer la fiche sur ce téléphone.', 'Cannot save the checklist on this phone.', 'इस फ़ोन पर चेकलिस्ट सेव नहीं हो सकी।'],
    ['Inapte', 'Unfit', 'अनुपयुक्त'],
    ['Indiquez votre entreprise.', 'Enter your company.', 'अपनी कंपनी का नाम लिखें।'],
    ['Informations', 'Details', 'जानकारी'],
    ['Installer', 'Install', 'इंस्टॉल करें'],
    ['Installer l’appli sur cet appareil', 'Install the app on this device', 'इस डिवाइस पर ऐप इंस्टॉल करें'],
    ['Installer l’appli sur cet iPhone ou iPad', 'Install the app on this iPhone or iPad', 'इस iPhone या iPad पर ऐप इंस्टॉल करें'],
    ['La photo n’a pas marché. Réessaie.', 'The photo did not work. Try again.', 'फ़ोटो नहीं खिंची। फिर से कोशिश करो।'],
    ['Langue', 'Language', 'भाषा'],
    ['par', 'by', 'by'],
    ['Langue de la voix', 'Voice language', 'आवाज़ की भाषा'],
    ['Le chef doit enregistrer ses engins dans l’espace chef.', 'The supervisor must register the machines in the supervisor area.', 'सुपरवाइज़र को सुपरवाइज़र पेज में मशीनें दर्ज करनी होंगी।'],
    ['Le code a 6 chiffres.', 'The code has 6 digits.', 'कोड में 6 अंक होते हैं।'],
    ['Le résultat s’affiche quand tous les points ont une réponse.', 'The result appears when every check has an answer.', 'सभी जाँचों का जवाब देने पर नतीजा दिखेगा।'],
    ['Merci. La fiche est envoyée. Appelle ton chef avant de démarrer.', 'Thank you. The checklist is sent. Call your supervisor before starting.', 'धन्यवाद। चेकलिस्ट भेज दी गई। शुरू करने से पहले अपने सुपरवाइज़र को बुलाओ।'],
    ['Merci. La fiche est envoyée. Ne démarre pas. Appelle la maintenance.', 'Thank you. The checklist is sent. Do not start. Call maintenance.', 'धन्यवाद। चेकलिस्ट भेज दी गई। मशीन शुरू मत करो। मेंटेनेंस को बुलाओ।'],
    ['Merci. La fiche est envoyée. Tu peux démarrer.', 'Thank you. The checklist is sent. You can start.', 'धन्यवाद। चेकलिस्ट भेज दी गई। तुम शुरू कर सकते हो।'],
    ['Merci. La fiche partira quand le réseau revient. Appelle ton chef avant de démarrer.', 'Thank you. The checklist will be sent when the network is back. Call your supervisor before starting.', 'धन्यवाद। नेटवर्क आने पर चेकलिस्ट भेज दी जाएगी। शुरू करने से पहले अपने सुपरवाइज़र को बुलाओ।'],
    ['Merci. La fiche partira quand le réseau revient. Ne démarre pas. Appelle la maintenance.', 'Thank you. The checklist will be sent when the network is back. Do not start. Call maintenance.', 'धन्यवाद। नेटवर्क आने पर चेकलिस्ट भेज दी जाएगी। मशीन शुरू मत करो। मेंटेनेंस को बुलाओ।'],
    ['Merci. La fiche partira quand le réseau revient. Tu peux démarrer.', 'Thank you. The checklist will be sent when the network is back. You can start.', 'धन्यवाद। नेटवर्क आने पर चेकलिस्ट भेज दी जाएगी। तुम शुरू कर सकते हो।'],
    ['Mode images et voix', 'Pictures and voice mode', 'चित्र और आवाज़ मोड'],
    ['Montre le niveau.', 'Show the level.', 'स्तर दिखाओ।'],
    ['Montre ton engin.', 'Show your machine.', 'अपनी मशीन दिखाओ।'],
    ['Ne démarre pas. Appelle la maintenance.', 'Do not start. Call maintenance.', 'मशीन शुरू मत करो। मेंटेनेंस को बुलाओ।'],
    ['Nom et prénom', 'Full name', 'पूरा नाम'],
    ['Nom et prénom de l’opérateur', 'Operator’s full name', 'ऑपरेटर का पूरा नाम'],
    ['Non conforme', 'Not OK', 'सही नहीं'],
    ['Nouvelle fiche', 'New checklist', 'नई चेकलिस्ट'],
    ['Nouvelle fiche de pré-démarrage', 'New pre-start checklist', 'नई प्री-स्टार्ट चेकलिस्ट'],
    ['OK', 'OK', 'ठीक'],
    ['Opérateur', 'Operator', 'ऑपरेटर'],
    ['Ouvrez l’appli une première fois avec du réseau pour la charger sur ce téléphone.', 'Open the app once with network to load it on this phone.', 'इस फ़ोन पर ऐप लोड करने के लिए इसे एक बार नेटवर्क के साथ खोलें।'],
    ['PAS BON', 'NOT GOOD', 'ठीक नहीं'],
    ['PAS CONCERNÉ', 'NOT APPLICABLE', 'लागू नहीं'],
    ['PASSER', 'SKIP', 'छोड़ें'],
    ['PRENDRE UNE PHOTO', 'TAKE A PHOTO', 'फ़ोटो लें'],
    ['Pas bon. Prends une photo du problème, puis appuie sur suivant.', 'Not good. Take a photo of the problem, then press next.', 'ठीक नहीं। समस्या की फ़ोटो लो, फिर आगे दबाओ।'],
    ['Pas de réseau', 'No network', 'नेटवर्क नहीं है'],
    ['Pas de réseau : réessayez.', 'No network: try again.', 'नेटवर्क नहीं है: फिर से कोशिश करें।'],
    ['Personne extérieure (sous-traitant, visiteur)', 'Outside person (subcontractor, visitor)', 'बाहरी व्यक्ति (सब-कॉन्ट्रैक्टर, आगंतुक)'],
    ['Personnel de l’entreprise', 'Company staff', 'कंपनी का कर्मचारी'],
    ['Photo du défaut', 'Photo of the defect', 'ख़राबी की फ़ोटो'],
    ['Photo du problème : {p}', 'Photo of the problem: {p}', 'समस्या की फ़ोटो: {p}'],
    ['Photo illisible : réessayer', 'Unreadable photo: try again', 'फ़ोटो पढ़ी नहीं जा सकी: फिर से लें'],
    ['Photo prise. Appuie sur suivant.', 'Photo taken. Press next.', 'फ़ोटो ले ली गई। आगे दबाओ।'],
    ['Plus de place pour un nouveau téléphone dans l’abonnement de l’entreprise : demandez au chef d’en libérer un.', 'No room for a new phone in the company’s subscription: ask the supervisor to free one.', 'कंपनी की सदस्यता में नए फ़ोन के लिए जगह नहीं है: सुपरवाइज़र से एक फ़ोन हटवाएँ।'],
    ['Point important', 'Important check', 'ज़रूरी जाँच'],
    ['Points non conformes :', 'Checks not OK:', 'जो जाँच ठीक नहीं:'],
    ['Pour les opérateurs qui lisent peu : un point par écran, gros boutons, voix.', 'For operators who read little: one check per screen, big buttons, voice.', 'कम पढ़ने वाले ऑपरेटरों के लिए: हर स्क्रीन पर एक जाँच, बड़े बटन, आवाज़।'],
    ['Prévenez votre responsable.', 'Tell your manager.', 'अपने मैनेजर को बताएँ।'],
    ['QUITTER', 'EXIT', 'बाहर निकलें'],
    ['Qui utilise ce téléphone ?', 'Who uses this phone?', 'यह फ़ोन कौन इस्तेमाल करता है?'],
    ['Quitter (la fiche est gardée)', 'Exit (the checklist is kept)', 'बाहर निकलें (चेकलिस्ट सुरक्षित रहेगी)'],
    ['REPRENDRE LA PHOTO', 'RETAKE THE PHOTO', 'फ़ोटो फिर से लें'],
    ['Recommencer à zéro', 'Start over', 'शुरू से भरें'],
    ['Refusée', 'Refused', 'अस्वीकृत'],
    ['Regarde le compteur et tape le chiffre. Si tu ne peux pas, appuie sur passer.', 'Look at the meter and type the number. If you cannot, press skip.', 'मीटर देखो और अंक लिखो। अगर नहीं कर सकते, तो छोड़ें दबाओ।'],
    ['Remplie le {d}', 'Filled on {d}', '{d} को भरी गई'],
    ['Reprendre la photo', 'Retake the photo', 'फ़ोटो फिर से लें'],
    ['Revenir en arrière', 'Go back', 'पीछे जाएँ'],
    ['Rien en attente : toutes les fiches sont parties.', 'Nothing waiting: all checklists have been sent.', 'कुछ भी बाकी नहीं: सभी चेकलिस्ट भेज दी गईं।'],
    ['SO', 'N/A', 'N/A'],
    ['SUIVANT', 'NEXT', 'आगे'],
    ['Sans objet', 'Not applicable', 'लागू नहीं'],
    ['Si c’est bien toi, appuie sur le bouton vert.', 'If it is you, press the green button.', 'अगर यह तुम हो, तो हरा बटन दबाओ।'],
    ['Signature : {r}', 'Signature: {r}', 'हस्ताक्षर: {r}'],
    ['Signe d’abord avec ton doigt dans le cadre.', 'First sign with your finger in the box.', 'पहले बॉक्स में उँगली से हस्ताक्षर करो।'],
    ['Signe d’abord dans le cadre.', 'First sign in the box.', 'पहले बॉक्स में हस्ताक्षर करो।'],
    ['Signe ici avec ton doigt', 'Sign here with your finger', 'यहाँ उँगली से हस्ताक्षर करो'],
    ['Signez avec le doigt dans le cadre.', 'Sign with your finger in the box.', 'बॉक्स में उँगली से हस्ताक्षर करें।'],
    ['Site : {s}', 'Site: {s}', 'साइट: {s}'],
    ['Supprimer', 'Delete', 'हटाएँ'],
    ['TERMINÉ', 'DONE', 'हो गया'],
    ['Tapez le code à 6 chiffres donné par votre chef, ou scannez le QR code de l’affiche du site. Il n’est demandé qu’une fois sur ce téléphone.', 'Type the 6-digit code given by your supervisor, or scan the QR code on the site poster. It is only asked once on this phone.', 'अपने सुपरवाइज़र से मिला 6 अंकों का कोड लिखें, या साइट के पोस्टर पर लगा QR कोड स्कैन करें। यह इस फ़ोन पर सिर्फ़ एक बार माँगा जाता है।'],
    ['Tiret', 'Dash', 'डैश'],
    ['Touche ton engin.', 'Tap your machine.', 'अपनी मशीन पर दबाओ।'],
    ['Tous les points sont conformes ou sans objet : démarrage autorisé.', 'All checks are OK or not applicable: start allowed.', 'सभी जाँच ठीक हैं या लागू नहीं: शुरू करने की अनुमति है।'],
    ['VALIDER', 'CONFIRM', 'पक्का करें'],
    ['Valider la fiche', 'Submit the checklist', 'चेकलिस्ट जमा करें'],
    ['Virgule', 'Comma', 'कॉमा'],
    ['Voix : non', 'Voice: off', 'आवाज़: बंद'],
    ['Voix : oui', 'Voice: on', 'आवाज़: चालू'],
    ['Voix de l’appli', 'App voice', 'ऐप की आवाज़'],
    ['Voix en {n}', 'Voice in {n}', '{n} में आवाज़'],
    ['Votre chef doit d’abord enregistrer ses engins dans l’espace chef.', 'Your supervisor must first register the machines in the supervisor area.', 'आपके सुपरवाइज़र को पहले सुपरवाइज़र पेज में मशीनें दर्ज करनी होंगी।'],
    ['Votre entreprise', 'Your company', 'आपकी कंपनी'],
    ['Votre nom', 'Your name', 'आपका नाम'],
    ['Votre nom (facultatif)', 'Your name (optional)', 'आपका नाम (वैकल्पिक)'],
    ['Vous êtes chef ?', 'Are you a supervisor?', 'क्या आप सुपरवाइज़र हैं?'],
    ['Zone de signature : signer avec le doigt', 'Signature box: sign with your finger', 'हस्ताक्षर का बॉक्स: उँगली से हस्ताक्षर करें'],
    ['brouillon en cours', 'draft in progress', 'अधूरी चेकलिस्ट'],
    ['signature manquante', 'signature missing', 'हस्ताक्षर नहीं है'],
    ['{c} (nombre)', '{c} (number)', '{c} (संख्या)'],
    ['{n} point(s) critique(s) non conforme(s) : engin interdit de démarrer. Consigner et prévenir la maintenance.', '{n} critical check(s) not OK: the machine must not be started. Lock it out and inform maintenance.', '{n} ज़रूरी जाँच ठीक नहीं: मशीन शुरू करना मना है। लॉक-आउट करें और मेंटेनेंस को बताएँ।'],
    ['{n} point(s) non conforme(s), aucun critique : démarrage seulement avec l’accord du superviseur.', '{n} check(s) not OK, none critical: start only with the supervisor’s approval.', '{n} जाँच ठीक नहीं, कोई ज़रूरी नहीं: सुपरवाइज़र की अनुमति से ही शुरू करें।'],
    ['{n} point(s) sans réponse', '{n} check(s) without an answer', '{n} जाँच का जवाब नहीं दिया'],
    ['{n} point(s) à contrôler', '{n} check(s) left', '{n} जाँच बाकी'],
    ['{n} points', '{n} checks', '{n} जाँच'],
    ['{n} à envoyer', '{n} to send', '{n} भेजना बाकी'],
    ['À envoyer', 'To send', 'भेजना बाकी'],
    ['À écrire une seule fois sur ce téléphone (le chef peut aider).', 'Written only once on this phone (the supervisor can help).', 'इस फ़ोन पर सिर्फ़ एक बार लिखना है (सुपरवाइज़र मदद कर सकते हैं)।'],
    ['Écouter la consigne', 'Listen to the instruction', 'निर्देश सुनें'],
    ['à remplir : {l}', 'to fill in: {l}', 'भरना बाकी: {l}'],
    // ---------------------------------------------------------------- messages du serveur
    ['Code incorrect : vérifiez le code donné par votre chef', 'Wrong code: check the code given by your supervisor', 'ग़लत कोड: अपने सुपरवाइज़र से मिला कोड जाँचें'],
    ['Abonnement suspendu : contactez GOOD ENGINEERS pour le renouveler. En attendant, utilisez les fiches papier.', 'Subscription suspended: contact GOOD ENGINEERS to renew it. Meanwhile, use the paper checklists.', 'सदस्यता निलंबित है: नवीनीकरण के लिए GOOD ENGINEERS से संपर्क करें। तब तक काग़ज़ की चेकलिस्ट इस्तेमाल करें।'],
    ['Ce téléphone n’est plus activé : demandez un nouveau code à votre chef', 'This phone is no longer activated: ask your supervisor for a new code', 'यह फ़ोन अब सक्रिय नहीं है: अपने सुपरवाइज़र से नया कोड माँगें'],
    ['Téléphone non activé', 'Phone not activated', 'फ़ोन सक्रिय नहीं है'],
    ['Trop d’essais : réessayez dans quelques minutes', 'Too many attempts: try again in a few minutes', 'बहुत ज़्यादा कोशिशें: कुछ मिनट बाद फिर कोशिश करें'],
    ['Fiche vide', 'Empty checklist', 'चेकलिस्ट खाली है'],
    ['Signature invalide', 'Invalid signature', 'हस्ताक्षर मान्य नहीं है'],
    ['Indiquez votre entreprise', 'Enter your company', 'अपनी कंपनी का नाम लिखें'],
    ['Engin {n} inconnu : demandez à votre chef de l’enregistrer dans le Prestart', 'Unknown machine {n}: ask your supervisor to register it in the Prestart', 'मशीन {n} दर्ज नहीं है: अपने सुपरवाइज़र से इसे Prestart में दर्ज करवाएँ'],
    ['Refusée ({n})', 'Refused ({n})', 'अस्वीकृत ({n})'],
    ['Champ obligatoire : {n}', 'Required field: {n}', 'ज़रूरी जानकारी: {n}'],
    ['Valeur invalide : {n}', 'Invalid value: {n}', 'मान्य मान नहीं: {n}'],
    ['Nombre invalide : {n}', 'Invalid number: {n}', 'मान्य संख्या नहीं: {n}'],
    ['Date invalide : {n}', 'Invalid date: {n}', 'मान्य तारीख़ नहीं: {n}'],
    ['Heure invalide : {n}', 'Invalid time: {n}', 'मान्य समय नहीं: {n}'],
    // ---------------------------------------------------------------- fiches LV, engin lourd, foreuse
    ['Véhicule léger (LV)', 'Light vehicle (LV)', 'हल्का वाहन (LV)'],
    ['Engin lourd', 'Heavy equipment', 'भारी मशीन'],
    ['Foreuse', 'Drill rig', 'ड्रिल रिग'],
    ['Conducteur (nom ; signature)', 'Driver (name; signature)', 'ड्राइवर (नाम; हस्ताक्षर)'],
    ['Conducteur', 'Driver', 'ड्राइवर'],
    ['HSE / superviseur', 'HSE / supervisor', 'HSE / सुपरवाइज़र'],
    ['Signature de l’opérateur', 'Operator’s signature', 'ऑपरेटर के हस्ताक्षर'],
    ['Responsable maintenance', 'Maintenance supervisor', 'मेंटेनेंस प्रभारी'],
    ['Superviseur / HSE', 'Supervisor / HSE', 'सुपरवाइज़र / HSE'],
    ['Numéro LV', 'LV number', 'LV नंबर'],
    ['Immatriculation', 'Registration number', 'रजिस्ट्रेशन नंबर'],
    ['Compteur actuel (km)', 'Current odometer (km)', 'अभी का मीटर (कि.मी.)'],
    ['Compteur prochaine PM (km)', 'Next service due (km)', 'अगली सर्विस (कि.मी.)'],
    ['Date', 'Date', 'तारीख़'],
    ['Shift (poste)', 'Shift', 'शिफ़्ट'],
    ['Jour', 'Day', 'दिन'],
    ['Nuit', 'Night', 'रात'],
    ['Heure de départ', 'Departure time', 'रवाना होने का समय'],
    ['Inspecté par (conducteur)', 'Inspected by (driver)', 'जाँच करने वाला (ड्राइवर)'],
    ['Équipement (n° de parc)', 'Equipment (fleet no.)', 'मशीन (फ़्लीट नंबर)'],
    ['Type d’engin', 'Machine type', 'मशीन का प्रकार'],
    ['Pelle', 'Excavator', 'एक्सकेवेटर'],
    ['Chargeuse', 'Loader', 'लोडर'],
    ['Tombereau', 'Dump truck', 'डंप ट्रक'],
    ['Bulldozer', 'Bulldozer', 'बुलडोज़र'],
    ['Niveleuse', 'Grader', 'ग्रेडर'],
    ['Autre', 'Other', 'अन्य'],
    ['Compteur début (h)', 'Start hour meter (h)', 'शुरुआती घंटा मीटर (घं.)'],
    ['Compteur fin (h)', 'End hour meter (h)', 'अंतिम घंटा मीटर (घं.)'],
    ['Heure de début', 'Start time', 'शुरू होने का समय'],
    ['Heure de fin', 'End time', 'ख़त्म होने का समय'],
    ['Nom de l’opérateur', 'Operator name', 'ऑपरेटर का नाम'],
    ['ID / code foreuse', 'Rig ID / code', 'रिग ID / कोड'],
    ['Marque / modèle', 'Make / model', 'कंपनी / मॉडल'],
    ['Méthode', 'Method', 'तरीका'],
    ['RC', 'RC', 'RC'],
    ['DD', 'DD', 'DD'],
    ['Production', 'Production', 'प्रोडक्शन'],
    ['Zone / fosse', 'Area / pit', 'क्षेत्र / पिट'],
    ['Heures moteur', 'Engine hours', 'इंजन घंटे'],
    ['Date d’inspection', 'Inspection date', 'जाँच की तारीख़'],
    ['Quart / shift', 'Shift', 'शिफ़्ट'],
    ['Nom opérateur', 'Operator name', 'ऑपरेटर का नाम'],
    ['Moteur / mécanique', 'Engine / mechanical', 'इंजन / मैकेनिकल'],
    ['moteur arrêté, sur sol plat', 'engine off, on level ground', 'इंजन बंद, समतल ज़मीन पर'],
    ['Eau de refroidissement', 'Coolant water', 'रेडिएटर का पानी (कूलेंट)'],
    ['Huile moteur', 'Engine oil', 'इंजन ऑयल'],
    ['Niveau gasoil', 'Diesel level', 'डीज़ल का स्तर'],
    ['Huile de direction', 'Power steering oil', 'स्टीयरिंग ऑयल'],
    ['Huile de frein', 'Brake fluid', 'ब्रेक ऑयल'],
    ['Niveau carburant', 'Fuel level', 'ईंधन का स्तर'],
    ['¼', '¼', '¼'],
    ['½', '½', '½'],
    ['Plein', 'Full', 'भरा'],
    ['Pneus', 'Tyres', 'टायर'],
    ['Frein de stationnement', 'Parking brake', 'पार्किंग ब्रेक (हैंड ब्रेक)'],
    ['Roue de secours', 'Spare wheel', 'स्टेपनी (अतिरिक्त पहिया)'],
    ['Bande réfléchissante', 'Reflective tape', 'रिफ़्लेक्टिव टेप'],
    ['Fuites sous le véhicule', 'Leaks under the vehicle', 'गाड़ी के नीचे रिसाव'],
    ['Batterie et câbles', 'Battery and cables', 'बैटरी और केबल'],
    ['Électricité', 'Electrical', 'बिजली'],
    ['moteur tournant', 'engine running', 'इंजन चालू'],
    ['Alarme de recul', 'Reversing alarm', 'रिवर्स अलार्म'],
    ['Klaxon', 'Horn', 'हॉर्न'],
    ['Phares', 'Headlights', 'हेडलाइट'],
    ['Feux arrière', 'Tail lights', 'पीछे की लाइट'],
    ['Feux stop', 'Brake lights', 'ब्रेक लाइट'],
    ['Clignotants / détresse', 'Indicators / hazard lights', 'इंडिकेटर / हैज़र्ड लाइट'],
    ['Gyrophare', 'Beacon light', 'बीकन लाइट'],
    ['Balais d’essuie-glace', 'Wiper blades', 'वाइपर ब्लेड'],
    ['Rétroviseurs', 'Mirrors', 'मिरर (शीशे)'],
    ['Ceinture de sécurité', 'Seat belt', 'सीट बेल्ट'],
    ['Vitres', 'Windows', 'खिड़की के शीशे'],
    ['Radio VHF', 'VHF radio', 'VHF रेडियो'],
    ['Documents', 'Documents', 'काग़ज़ात'],
    ['à bord du véhicule', 'on board the vehicle', 'गाड़ी में'],
    ['Carte grise', 'Vehicle registration', 'गाड़ी का रजिस्ट्रेशन'],
    ['Assurance valide', 'Valid insurance', 'वैध बीमा'],
    ['Visite technique à jour', 'Technical inspection up to date', 'फ़िटनेस जाँच वैध'],
    ['Permis de conduire', 'Driving licence', 'ड्राइविंग लाइसेंस'],
    ['Urgences', 'Emergencies', 'आपातकाल'],
    ['équipements obligatoires', 'mandatory equipment', 'ज़रूरी उपकरण'],
    ['Premiers secours', 'First aid', 'प्राथमिक उपचार'],
    ['Extincteur', 'Fire extinguisher', 'अग्निशामक (फ़ायर एक्सटिंग्विशर)'],
    ['Triangle de signalisation', 'Warning triangle', 'चेतावनी त्रिकोण'],
    ['Trousse à outils', 'Tool kit', 'औज़ार किट'],
    ['Cric', 'Jack', 'जैक'],
    ['Kit anti-pollution', 'Spill kit', 'स्पिल किट'],
    ['Tour de l’engin et niveaux', 'Walk-around and levels', 'मशीन के चारों ओर जाँच और स्तर'],
    ['moteur arrêté, engin calé', 'engine off, machine chocked', 'इंजन बंद, मशीन को चॉक लगाकर'],
    ['Benne', 'Dump body (tray)', 'डंप बॉडी (ट्रे)'],
    ['Pneus / chenilles', 'Tyres / tracks', 'टायर / ट्रैक'],
    ['Fuite d’huile', 'Oil leak', 'तेल का रिसाव'],
    ['Caméras', 'Cameras', 'कैमरे'],
    ['Huile hydraulique', 'Hydraulic oil', 'हाइड्रोलिक ऑयल'],
    ['Liquide de refroidissement', 'Coolant', 'कूलेंट'],
    ['Flexibles hydrauliques', 'Hydraulic hoses', 'हाइड्रोलिक होज़'],
    ['Marches et mains courantes', 'Steps and handrails', 'सीढ़ियाँ और हैंडरेल'],
    ['Graissage', 'Greasing', 'ग्रीसिंग'],
    ['Cabine et commandes', 'Cab and controls', 'केबिन और कंट्रोल'],
    ['Siège', 'Seat', 'सीट'],
    ['Direction', 'Steering', 'स्टीयरिंग'],
    ['Freins', 'Brakes', 'ब्रेक'],
    ['Essuie-glace', 'Wipers', 'वाइपर'],
    ['Climatisation', 'Air conditioning', 'एयर कंडीशनिंग (AC)'],
    ['Signalisation et communication', 'Signals and communication', 'सिग्नल और संचार'],
    ['Gyrophares', 'Beacon lights', 'बीकन लाइट'],
    ['Clignotants', 'Indicators', 'इंडिकेटर'],
    ['Klaxons', 'Horns', 'हॉर्न'],
    ['Radio', 'Radio', 'रेडियो'],
    ['Extincteurs', 'Fire extinguishers', 'अग्निशामक (फ़ायर एक्सटिंग्विशर)'],
    ['Kit de soin', 'First aid kit', 'प्राथमिक उपचार किट'],
    ['Arrêt d’urgence', 'Emergency stop', 'इमरजेंसी स्टॉप'],
    ['Extinction automatique', 'Fire suppression system', 'ऑटोमैटिक फ़ायर सप्रेशन'],
    ['Cales de roue', 'Wheel chocks', 'व्हील चॉक'],
    ['Selon le type d’engin', 'Depending on the machine type', 'मशीन के प्रकार के अनुसार'],
    ['cocher SO si l’engin n’est pas concerné', 'tick N/A if it does not apply to the machine', 'अगर मशीन पर लागू नहीं तो N/A चुनें'],
    ['Godet et dents', 'Bucket and teeth', 'बकेट और दाँत'],
    ['Pelle, chargeuse', 'Excavator, loader', 'एक्सकेवेटर, लोडर'],
    ['Rotation tourelle', 'Swing (slewing)', 'स्विंग (घुमाव)'],
    ['Barre d’articulation', 'Articulation lock bar', 'आर्टिकुलेशन लॉक बार'],
    ['Ralentisseur', 'Retarder', 'रिटार्डर'],
    ['Lame et ripper', 'Blade and ripper', 'ब्लेड और रिपर'],
    ['Bull, niveleuse', 'Dozer, grader', 'डोज़र, ग्रेडर'],
    ['Chenilles et galets', 'Tracks and rollers', 'ट्रैक और रोलर'],
    ['Bull, pelle', 'Dozer, excavator', 'डोज़र, एक्सकेवेटर'],
    ['Niveaux et fluides', 'Levels and fluids', 'स्तर और तरल'],
    ['moteur arrêté', 'engine off', 'इंजन बंद'],
    ['Absence de fuites', 'No leaks', 'कोई रिसाव नहीं'],
    ['Huile compresseur', 'Compressor oil', 'कंप्रेसर ऑयल'],
    ['Sécurité et signalisation', 'Safety and signals', 'सुरक्षा और सिग्नल'],
    ['Arrêts d’urgence', 'Emergency stops', 'इमरजेंसी स्टॉप'],
    ['Klaxon et alarme de recul', 'Horn and reversing alarm', 'हॉर्न और रिवर्स अलार्म'],
    ['Gyrophare et feux de travail', 'Beacon and work lights', 'बीकन और वर्क लाइट'],
    ['Vitres, rétros, caméras', 'Windows, mirrors, cameras', 'शीशे, मिरर, कैमरे'],
    ['Cage de rotation', 'Rotation guard (cage)', 'रोटेशन गार्ड (केज)'],
    ['Structure et mât de forage', 'Structure and drill mast', 'ढाँचा और ड्रिल मास्ट'],
    ['Fissures mât et châssis', 'Cracks in mast and frame', 'मास्ट और चेसिस में दरारें'],
    ['Tête de rotation', 'Rotation head', 'रोटेशन हेड'],
    ['Glissières, patins', 'Slides, wear pads', 'स्लाइड, वियर पैड'],
    ['Vérins de calage et mât', 'Levelling jacks and mast rams', 'लेवलिंग जैक और मास्ट सिलेंडर'],
    ['Attaches anti-fouet', 'Whip checks', 'व्हिप चेक (होज़ सेफ़्टी क्लिप)'],
    ['Éléments de levage et traction', 'Lifting and pulling parts', 'उठाने और खींचने के पुर्ज़े'],
    ['Câbles métalliques', 'Wire ropes', 'वायर रोप'],
    ['Poulies et serre-câbles', 'Sheaves and rope clips', 'पुली (शीव) और रोप क्लिप'],
    ['Crochets et linguets', 'Hooks and safety latches', 'हुक और सेफ़्टी लैच'],
    ['Chaînes de traction', 'Pull-down chains', 'पुल-डाउन चेन'],
    ['Mâchoires et dévisseur', 'Breakout jaws and wrench', 'ब्रेकआउट जॉ और रिंच'],
    ['Élingues et manilles', 'Slings and shackles', 'स्लिंग और शैकल'],
    ['Train de roulement / porteur', 'Undercarriage / carrier', 'अंडरकैरिज / कैरियर'],
    ['Chenilles', 'Tracks', 'ट्रैक'],
    ['Frein de parc et d’urgence', 'Parking and emergency brake', 'पार्किंग और इमरजेंसी ब्रेक'],
    ['Débris dans le train', 'Debris in the undercarriage', 'अंडरकैरिज में मलबा'],
    ['Marches et garde-corps', 'Steps and guardrails', 'सीढ़ियाँ और रेलिंग'],
    ['Aire de forage et outils', 'Drilling area and tools', 'ड्रिलिंग क्षेत्र और औज़ार'],
    ['Plateforme balisée', 'Drill pad barricaded', 'ड्रिल पैड की घेराबंदी'],
    ['Aucune ligne électrique', 'No overhead power lines', 'ऊपर बिजली की कोई लाइन नहीं'],
    ['Tiges et filetages', 'Rods and threads', 'रॉड और थ्रेड'],
    ['Taillant / marteau', 'Bit / hammer', 'बिट / हैमर'],
    ['Lubrificateur', 'Lubricator', 'लुब्रिकेटर'],
    ['Abattage poussières', 'Dust suppression', 'धूल नियंत्रण'],
    ['Selon la méthode', 'Depending on the method', 'तरीके के अनुसार'],
    ['cocher SO pour les autres méthodes', 'tick N/A for the other methods', 'दूसरे तरीकों के लिए N/A चुनें'],
    ['Cyclone', 'Cyclone', 'साइक्लोन'],
    ['Forage RC', 'RC drilling', 'RC ड्रिलिंग'],
    ['Séparateur (splitter)', 'Splitter', 'स्प्लिटर'],
    ['Pompe à boue', 'Mud pump', 'मड पंप'],
    ['Carottage DD', 'DD core drilling', 'DD कोर ड्रिलिंग'],
    ['Tube carottier', 'Core barrel', 'कोर बैरल'],
    ['Carrousel de tiges', 'Rod carousel', 'रॉड कैरोसेल'],
    ['Plan de foration', 'Drill plan', 'ड्रिल प्लान'],
  ];
  const DICO = { en: {}, hi: {} };
  for (const [fr, en, hi] of TEXTES) { DICO.en[fr] = en; DICO.hi[fr] = hi; }

  // Messages du serveur qui contiennent un nom (engin, champ) : traduits par motif
  const MOTIFS = [
    [/^Engin (.+) inconnu : demandez à votre chef de l’enregistrer dans le Prestart$/, 'Engin {n} inconnu : demandez à votre chef de l’enregistrer dans le Prestart'],
    [/^Refusée \((\d+)\)$/, 'Refusée ({n})'],
    [/^Champ obligatoire : (.+)$/, 'Champ obligatoire : {n}'],
    [/^Valeur invalide : (.+)$/, 'Valeur invalide : {n}'],
    [/^Nombre invalide : (.+)$/, 'Nombre invalide : {n}'],
    [/^Date invalide : (.+)$/, 'Date invalide : {n}'],
    [/^Heure invalide : (.+)$/, 'Heure invalide : {n}'],
  ];

  const lire = () => { try { const v = JSON.parse(localStorage.getItem('langue')); return LOCALES[v] ? v : null; } catch { return null; } };
  const detecter = () => {
    const liste = typeof navigator !== 'undefined' ? (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']) : [];
    for (const l of liste) { const c = String(l).slice(0, 2).toLowerCase(); if (LOCALES[c]) return c; }
    return 'fr';
  };
  let courante = (typeof localStorage !== 'undefined' && lire()) || detecter();

  const remplir = (s, v) => (v ? String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? '')) : s);
  function t(s, v) {
    const d = DICO[courante];
    return remplir(d && d[s] != null ? d[s] : s, v);
  }
  function serveur(m) {
    if (!m) return '';
    if (courante === 'fr' || DICO[courante][m] != null) return t(m);
    for (const [re, cle] of MOTIFS) { const x = re.exec(m); if (x) return t(cle, { n: t(x[1]) }); }
    return m;
  }
  function appliquer() { try { document.documentElement.lang = courante; } catch { /* rien */ } }
  function changer(code) {
    if (!LOCALES[code]) return;
    courante = code;
    try { localStorage.setItem('langue', JSON.stringify(code)); } catch { /* stockage bloqué */ }
    appliquer();
  }

  // Fiches affichées dans la langue choisie : textes traduits, identifiants et options inchangés
  function fiches(brutes) {
    if (!brutes || courante === 'fr') return brutes;
    const tr = (x) => (typeof x === 'string' ? t(x) : x);
    const sortie = {};
    for (const [cle, f] of Object.entries(brutes)) {
      sortie[cle] = { ...f, title: tr(f.title), roles: (f.roles || []).map(tr),
        fields: f.fields.map((c) => ({ ...c, label: tr(c.label) })),
        sections: f.sections.map((s) => ({ ...s, title: tr(s.title), sub: s.sub ? tr(s.sub) : s.sub,
          items: s.items.map((it) => ({ ...it, title: tr(it.title), sub: it.sub ? tr(it.sub) : it.sub })) })) };
    }
    return sortie;
  }

  // Choix de la langue : liste compacte (bandeau du haut) ou trois gros boutons (activation du téléphone)
  function selecteur(siChange, { grand = false } = {}) {
    if (grand) {
      const zone = document.createElement('div');
      zone.className = 'langues';
      zone.setAttribute('role', 'group');
      zone.setAttribute('aria-label', t('Langue'));
      for (const [code, nom] of LANGUES) {
        const b = document.createElement('button');
        b.type = 'button';
        b.lang = code;
        b.textContent = nom;
        b.setAttribute('aria-pressed', String(code === courante));
        b.addEventListener('click', () => siChange(code));
        zone.append(b);
      }
      return zone;
    }
    const sel = document.createElement('select');
    sel.className = 'choix-langue';
    sel.setAttribute('aria-label', t('Langue'));
    for (const [code, nom] of LANGUES) {
      const o = document.createElement('option');
      o.value = code;
      o.textContent = nom;
      o.lang = code;
      sel.append(o);
    }
    sel.value = courante;
    sel.addEventListener('change', () => siChange(sel.value));
    return sel;
  }

  const api = { LANGUES, TEXTES, langue: () => courante, t, serveur, changer, appliquer, fiches, selecteur,
    locale: () => LOCALES[courante], voix: () => VOIX[courante] };
  if (typeof self !== 'undefined') self.PrestartLangue = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
