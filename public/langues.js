'use strict';
/* Langues de l'appli opérateur : français (langue d'origine), anglais, hindi, chinois (simplifié).
   PrestartLangue.t('Texte en français', { n: 3 }) → le texte dans la langue choisie sur le téléphone.
   Les valeurs enregistrées dans les fiches (choix, options, résultats) restent en français : seul l'affichage
   change, l'espace chef, l'impression et la plateforme lisent donc les fiches comme avant.
   Pour ajouter une langue : une colonne de plus dans TEXTES, et une ligne dans LANGUES, LOCALES et VOIX. */
(() => {
  const LANGUES = [['fr', 'Français'], ['en', 'English'], ['hi', 'हिन्दी'], ['zh', '中文']];
  const LOCALES = { fr: 'fr-FR', en: 'en-GB', hi: 'hi-IN', zh: 'zh-CN' };
  const VOIX = { fr: 'fr-FR', en: 'en-GB', hi: 'hi-IN', zh: 'zh-CN' };

  // [français, anglais, hindi, chinois]
  const TEXTES = [
    // ---------------------------------------------------------------- appli
    ['Abonnement suspendu.', 'Subscription suspended.', 'सदस्यता निलंबित है।', '订阅已暂停。'],
    ['Abonnement terminé.', 'Subscription ended.', 'सदस्यता समाप्त हो गई है।', '订阅已到期。'],
    ['Accueil', 'Home', 'होम', '首页'],
    ['Activation impossible.', 'Activation failed.', 'सक्रियण नहीं हो सका।', '激活失败。'],
    ['Activer', 'Turn on', 'चालू करें', '开启'],
    ['Activer ce téléphone', 'Activate this phone', 'यह फ़ोन सक्रिय करें', '激活此手机'],
    ['Activé : un point par écran, gros boutons, consignes lues à voix haute.', 'On: one check per screen, big buttons, instructions read aloud.', 'चालू: हर स्क्रीन पर एक जाँच, बड़े बटन, निर्देश बोलकर सुनाए जाते हैं।', '已开启：每屏一项检查，大按钮，语音朗读提示。'],
    ['Ajouter une photo', 'Add a photo', 'फ़ोटो जोड़ें', '添加照片'],
    ['Appelle ton chef avant de démarrer.', 'Call your supervisor before starting.', 'शुरू करने से पहले अपने सुपरवाइज़र को बुलाओ।', '启动前请呼叫你的主管。'],
    ['Apte', 'Fit', 'उपयुक्त', '合格'],
    ['Apte sous réserve', 'Fit with reservation', 'शर्त के साथ उपयुक्त', '有条件合格'],
    ['Attention, point important.', 'Warning, important check.', 'ध्यान दो, ज़रूरी जाँच।', '注意，重要检查项。'],
    ['Aucun engin', 'No machine', 'कोई मशीन नहीं', '没有设备'],
    ['Aucun engin enregistré pour ce type', 'No machine registered for this type', 'इस प्रकार की कोई मशीन दर्ज नहीं है', '此类别没有登记的设备'],
    ['Aucune fiche envoyée pour l’instant.', 'No checklist sent yet.', 'अभी तक कोई चेकलिस्ट नहीं भेजी गई।', '尚未发送任何检查表。'],
    ['Avancement', 'Progress', 'प्रगति', '进度'],
    ['BON', 'GOOD', 'ठीक है', '正常'],
    ['Bonjour {n}.', 'Hello {n}.', 'नमस्ते {n}।', '你好，{n}。'],
    ['Brouillon repris.', 'Draft restored.', 'अधूरी चेकलिस्ट वापस खोली गई।', '已恢复草稿。'],
    ['CORRIGER', 'CHANGE', 'बदलें', '修改'],
    ['Ce chiffre n’est pas bon. Efface et recommence.', 'This number is not right. Delete it and try again.', 'यह अंक सही नहीं है। मिटाकर फिर से लिखो।', '数字不对。请删除后重新输入。'],
    ['Ce n’est pas moi', 'This is not me', 'यह मैं नहीं हूँ', '不是我'],
    ['Ce téléphone est déjà activé pour {e} ({s}). Activez-le ici pour le passer sur ce site.', 'This phone is already activated for {e} ({s}). Activate it here to move it to this site.', 'यह फ़ोन पहले से {e} ({s}) के लिए सक्रिय है। इसे इस साइट पर लाने के लिए यहाँ सक्रिय करें।', '此手机已为 {e}（{s}）激活。在此激活即可转到本工地。'],
    ['Ce téléphone n’est plus activé : demandez un nouveau code à votre chef. Les fiches en attente sont gardées.', 'This phone is no longer activated: ask your supervisor for a new code. Checklists waiting to be sent are kept.', 'यह फ़ोन अब सक्रिय नहीं है: अपने सुपरवाइज़र से नया कोड माँगें। भेजने के लिए बाकी चेकलिस्ट सुरक्षित हैं।', '此手机已不再激活：请向主管索取新代码。待发送的检查表会保留。'],
    ['Chaque téléphone activé compte dans l’abonnement de l’entreprise.', 'Each activated phone counts in the company’s subscription.', 'हर सक्रिय फ़ोन कंपनी की सदस्यता में गिना जाता है।', '每部激活的手机都计入公司的订阅数量。'],
    ['Choisir l’engin…', 'Choose the machine…', 'मशीन चुनें…', '选择设备…'],
    ['Choisis la méthode de forage.', 'Choose the drilling method.', 'ड्रिलिंग का तरीका चुनो।', '选择钻探方式。'],
    ['Choisis ton engin', 'Choose your machine', 'अपनी मशीन चुनो', '选择你的设备'],
    ['Choisis ton engin.', 'Choose your machine.', 'अपनी मशीन चुनो।', '选择你的设备。'],
    ['Code du site lu sur l’affiche. Il n’est demandé qu’une fois sur ce téléphone.', 'Site code read from the poster. It is only asked once on this phone.', 'साइट का कोड पोस्टर से पढ़ लिया गया। यह इस फ़ोन पर सिर्फ़ एक बार माँगा जाता है।', '已从海报读取工地代码。此手机只需输入一次。'],
    ['Code à 6 chiffres', '6-digit code', '6 अंकों का कोड', '6位数代码'],
    ['Commentaires', 'Comments', 'टिप्पणियाँ', '备注'],
    ['Conforme', 'OK', 'सही', '合格'],
    ['Contactez GOOD ENGINEERS. En attendant, utilisez les fiches papier.', 'Contact GOOD ENGINEERS. Meanwhile, use the paper checklists.', 'GOOD ENGINEERS से संपर्क करें। तब तक काग़ज़ की चेकलिस्ट इस्तेमाल करें।', '请联系 GOOD ENGINEERS。在此期间请使用纸质检查表。'],
    ['C’EST MOI', 'IT’S ME', 'यह मैं हूँ', '是我'],
    ['C’est bon ?', 'Is it good?', 'क्या यह ठीक है?', '正常吗？'],
    ['C’est bon. Tu peux démarrer.', 'All good. You can start.', 'सब ठीक है। तुम शुरू कर सकते हो।', '一切正常。可以启动。'],
    ['C’est bon. Tu peux démarrer. Signe avec ton doigt dans le cadre, puis appuie sur envoyer.', 'All good. You can start. Sign with your finger in the box, then press send.', 'सब ठीक है। तुम शुरू कर सकते हो। बॉक्स में उँगली से हस्ताक्षर करो, फिर भेजें दबाओ।', '一切正常。可以启动。请用手指在框内签名，然后点“发送”。'],
    ['Danger ! Ne démarre pas. Appelle la maintenance. Signe avec ton doigt dans le cadre, puis appuie sur envoyer.', 'Danger! Do not start. Call maintenance. Sign with your finger in the box, then press send.', 'ख़तरा! मशीन शुरू मत करो। मेंटेनेंस को बुलाओ। बॉक्स में उँगली से हस्ताक्षर करो, फिर भेजें दबाओ।', '危险！不要启动。请呼叫维修人员。请用手指在框内签名，然后点“发送”。'],
    ['Dans Safari : bouton Partager, puis « Sur l’écran d’accueil ».', 'In Safari: Share button, then “Add to Home Screen”.', 'Safari में: शेयर बटन, फिर “होम स्क्रीन में जोड़ें”।', '在 Safari 中：点“分享”按钮，然后选“添加到主屏幕”。'],
    ['Demande à ton chef d’écrire ton nom. Il faut le faire une seule fois.', 'Ask your supervisor to write your name. It is done only once.', 'अपने सुपरवाइज़र से अपना नाम लिखवाओ। यह सिर्फ़ एक बार करना है।', '请主管帮你写上姓名。只需写一次。'],
    ['Dernières fiches envoyées depuis ce téléphone', 'Last checklists sent from this phone', 'इस फ़ोन से भेजी गई पिछली चेकलिस्ट', '此手机最近发送的检查表'],
    ['Défaut constaté (facultatif)…', 'Defect found (optional)…', 'मिली ख़राबी (वैकल्पिक)…', '发现的问题（选填）…'],
    ['Défauts constatés, à qui ils ont été signalés…', 'Defects found, who they were reported to…', 'मिली ख़राबियाँ, किसे बताई गईं…', '发现的问题，已报告给谁…'],
    ['Déjà {n} point critique non conforme : l’engin ne pourra pas démarrer.', 'Already {n} critical check not OK: the machine will not be allowed to start.', 'पहले ही {n} ज़रूरी जाँच ठीक नहीं: मशीन शुरू नहीं हो पाएगी।', '已有 {n} 项关键检查不合格：设备不能启动。'],
    ['Démarrage autorisé.', 'Start allowed.', 'शुरू करने की अनुमति है।', '允许启动。'],
    ['Démarrage seulement avec l’accord du superviseur.', 'Start only with the supervisor’s approval.', 'सुपरवाइज़र की अनुमति से ही शुरू करें।', '须经主管同意才能启动。'],
    ['Désactiver', 'Turn off', 'बंद करें', '关闭'],
    ['ENVOYER', 'SEND', 'भेजें', '发送'],
    ['Effacer', 'Clear', 'मिटाएँ', '清除'],
    ['Effacer la signature', 'Clear the signature', 'हस्ताक्षर मिटाएँ', '清除签名'],
    ['Effacer le dernier signe', 'Delete the last character', 'आख़िरी अंक मिटाएँ', '删除最后一位'],
    ['Elle s’ouvre ensuite comme une appli, même sans réseau.', 'It then opens like an app, even without network.', 'फिर यह ऐप की तरह खुलेगी, नेटवर्क के बिना भी।', '之后可像应用一样打开，没有网络也能用。'],
    ['En attente', 'Waiting', 'भेजना बाकी', '待发送'],
    ['En ligne', 'Online', 'ऑनलाइन', '在线'],
    ['Encore {n} jour d’utilisation.', '{n} day of use left.', 'इस्तेमाल के लिए {n} दिन बचा है।', '还可使用 {n} 天。'],
    ['Encore {n} jours d’utilisation.', '{n} days of use left.', 'इस्तेमाल के लिए {n} दिन बचे हैं।', '还可使用 {n} 天。'],
    ['Engin interdit de démarrer : consigner (cadenas + étiquette) et prévenir la maintenance.', 'The machine must not be started: lock it out (padlock + tag) and inform maintenance.', 'मशीन शुरू करना मना है: लॉक-आउट करें (ताला + टैग) और मेंटेनेंस को बताएँ।', '设备禁止启动：上锁挂牌（挂锁＋标签），并通知维修。'],
    ['Envoi automatique en cours…', 'Sending automatically…', 'अपने-आप भेजा जा रहा है…', '正在自动发送…'],
    ['Envoi en cours…', 'Sending…', 'भेजा जा रहा है…', '正在发送…'],
    ['Envoi…', 'Sending…', 'भेजा जा रहा है…', '正在发送…'],
    ['Envoyer maintenant', 'Send now', 'अभी भेजें', '立即发送'],
    ['Espace chef', 'Supervisor area', 'सुपरवाइज़र पेज', '主管页面'],
    ['Ex. Ouedraogo Issa, ou Téléphone LV-07', 'E.g. Ouedraogo Issa, or Phone LV-07', 'जैसे Ouedraogo Issa, या फ़ोन LV-07', '例如：Ouedraogo Issa，或 手机 LV-07'],
    ['Ex. TRANSPORTS SAWADOGO', 'E.g. SAWADOGO TRANSPORT', 'जैसे SAWADOGO TRANSPORT', '例如：SAWADOGO 运输公司'],
    ['Fiche enregistrée sur ce téléphone : elle partira automatiquement dès que le réseau revient.', 'Checklist saved on this phone: it will be sent automatically as soon as the network is back.', 'चेकलिस्ट इस फ़ोन पर सेव है: नेटवर्क आते ही अपने-आप भेज दी जाएगी।', '检查表已保存在此手机上：网络恢复后会自动发送。'],
    ['Fiche envoyée au chef.', 'Checklist sent to the supervisor.', 'चेकलिस्ट सुपरवाइज़र को भेज दी गई।', '检查表已发送给主管。'],
    ['Fiche envoyée au superviseur.', 'Checklist sent to the supervisor.', 'चेकलिस्ट सुपरवाइज़र को भेज दी गई।', '检查表已发送给主管。'],
    ['Fiche gardée sur le téléphone : elle partira quand le réseau revient.', 'Checklist kept on the phone: it will be sent when the network is back.', 'चेकलिस्ट फ़ोन पर रखी है: नेटवर्क आने पर भेज दी जाएगी।', '检查表保存在手机上：网络恢复后会发送。'],
    ['Fiche incomplète : {l}.', 'Checklist incomplete: {l}.', 'चेकलिस्ट अधूरी है: {l}।', '检查表未完成：{l}。'],
    ['Garder l’activation actuelle', 'Keep the current activation', 'अभी की सक्रियता रखें', '保留当前激活'],
    ['Hors ligne', 'Offline', 'ऑफ़लाइन', '离线'],
    ['Hors ligne : les fiches partiront dès que le réseau revient.', 'Offline: checklists will be sent as soon as the network is back.', 'ऑफ़लाइन: नेटवर्क आते ही चेकलिस्ट भेज दी जाएँगी।', '离线：网络恢复后检查表会立即发送。'],
    ['Il faut du réseau pour activer le téléphone (une seule fois).', 'Network is needed to activate the phone (only once).', 'फ़ोन सक्रिय करने के लिए नेटवर्क चाहिए (सिर्फ़ एक बार)।', '激活手机需要网络（只需一次）。'],
    ['Il faut d’abord écrire le nom.', 'First write the name.', 'पहले नाम लिखो।', '请先写上姓名。'],
    ['Il n’y a pas encore d’engin. Demande à ton chef de les enregistrer.', 'There is no machine yet. Ask your supervisor to register them.', 'अभी कोई मशीन नहीं है। अपने सुपरवाइज़र से मशीनें दर्ज करवाओ।', '还没有设备。请主管先登记设备。'],
    ['Il y a un problème. Appelle ton chef avant de démarrer. Signe avec ton doigt dans le cadre, puis appuie sur envoyer.', 'There is a problem. Call your supervisor before starting. Sign with your finger in the box, then press send.', 'एक समस्या है। शुरू करने से पहले अपने सुपरवाइज़र को बुलाओ। बॉक्स में उँगली से हस्ताक्षर करो, फिर भेजें दबाओ।', '有问题。启动前请呼叫你的主管。请用手指在框内签名，然后点“发送”。'],
    ['Impossible d’enregistrer la fiche sur ce téléphone (stockage plein ou bloqué).', 'Cannot save the checklist on this phone (storage full or blocked).', 'इस फ़ोन पर चेकलिस्ट सेव नहीं हो सकी (स्टोरेज भरा है या बंद है)।', '无法在此手机上保存检查表（存储已满或被禁用）。'],
    ['Impossible d’enregistrer la fiche sur ce téléphone.', 'Cannot save the checklist on this phone.', 'इस फ़ोन पर चेकलिस्ट सेव नहीं हो सकी।', '无法在此手机上保存检查表。'],
    ['Inapte', 'Unfit', 'अनुपयुक्त', '不合格'],
    ['Indiquez votre entreprise.', 'Enter your company.', 'अपनी कंपनी का नाम लिखें।', '请填写您的公司名称。'],
    ['Informations', 'Details', 'जानकारी', '基本信息'],
    ['Installer', 'Install', 'इंस्टॉल करें', '安装'],
    ['Installer l’appli sur cet appareil', 'Install the app on this device', 'इस डिवाइस पर ऐप इंस्टॉल करें', '在此设备上安装应用'],
    ['Installer l’appli sur cet iPhone ou iPad', 'Install the app on this iPhone or iPad', 'इस iPhone या iPad पर ऐप इंस्टॉल करें', '在此 iPhone 或 iPad 上安装应用'],
    ['La photo n’a pas marché. Réessaie.', 'The photo did not work. Try again.', 'फ़ोटो नहीं खिंची। फिर से कोशिश करो।', '拍照失败。请重试。'],
    ['Langue', 'Language', 'भाषा', '语言'],
    ['par', 'by', 'by', 'by'],
    ['Langue de la voix', 'Voice language', 'आवाज़ की भाषा', '语音语言'],
    ['Le chef doit enregistrer ses engins dans l’espace chef.', 'The supervisor must register the machines in the supervisor area.', 'सुपरवाइज़र को सुपरवाइज़र पेज में मशीनें दर्ज करनी होंगी।', '主管需要在主管页面登记设备。'],
    ['Le code a 6 chiffres.', 'The code has 6 digits.', 'कोड में 6 अंक होते हैं।', '代码为6位数字。'],
    ['Le résultat s’affiche quand tous les points ont une réponse.', 'The result appears when every check has an answer.', 'सभी जाँचों का जवाब देने पर नतीजा दिखेगा।', '所有检查项都回答后显示结果。'],
    ['Merci. La fiche est envoyée. Appelle ton chef avant de démarrer.', 'Thank you. The checklist is sent. Call your supervisor before starting.', 'धन्यवाद। चेकलिस्ट भेज दी गई। शुरू करने से पहले अपने सुपरवाइज़र को बुलाओ।', '谢谢。检查表已发送。启动前请呼叫你的主管。'],
    ['Merci. La fiche est envoyée. Ne démarre pas. Appelle la maintenance.', 'Thank you. The checklist is sent. Do not start. Call maintenance.', 'धन्यवाद। चेकलिस्ट भेज दी गई। मशीन शुरू मत करो। मेंटेनेंस को बुलाओ।', '谢谢。检查表已发送。不要启动。请呼叫维修人员。'],
    ['Merci. La fiche est envoyée. Tu peux démarrer.', 'Thank you. The checklist is sent. You can start.', 'धन्यवाद। चेकलिस्ट भेज दी गई। तुम शुरू कर सकते हो।', '谢谢。检查表已发送。可以启动。'],
    ['Merci. La fiche partira quand le réseau revient. Appelle ton chef avant de démarrer.', 'Thank you. The checklist will be sent when the network is back. Call your supervisor before starting.', 'धन्यवाद। नेटवर्क आने पर चेकलिस्ट भेज दी जाएगी। शुरू करने से पहले अपने सुपरवाइज़र को बुलाओ।', '谢谢。网络恢复后检查表会发送。启动前请呼叫你的主管。'],
    ['Merci. La fiche partira quand le réseau revient. Ne démarre pas. Appelle la maintenance.', 'Thank you. The checklist will be sent when the network is back. Do not start. Call maintenance.', 'धन्यवाद। नेटवर्क आने पर चेकलिस्ट भेज दी जाएगी। मशीन शुरू मत करो। मेंटेनेंस को बुलाओ।', '谢谢。网络恢复后检查表会发送。不要启动。请呼叫维修人员。'],
    ['Merci. La fiche partira quand le réseau revient. Tu peux démarrer.', 'Thank you. The checklist will be sent when the network is back. You can start.', 'धन्यवाद। नेटवर्क आने पर चेकलिस्ट भेज दी जाएगी। तुम शुरू कर सकते हो।', '谢谢。网络恢复后检查表会发送。可以启动。'],
    ['Mode images et voix', 'Pictures and voice mode', 'चित्र और आवाज़ मोड', '图片和语音模式'],
    ['Montre le niveau.', 'Show the level.', 'स्तर दिखाओ।', '请选择液位。'],
    ['Montre ton engin.', 'Show your machine.', 'अपनी मशीन दिखाओ।', '请指出你的设备。'],
    ['Ne démarre pas. Appelle la maintenance.', 'Do not start. Call maintenance.', 'मशीन शुरू मत करो। मेंटेनेंस को बुलाओ।', '不要启动。请呼叫维修人员。'],
    ['Nom et prénom', 'Full name', 'पूरा नाम', '姓名'],
    ['Nom et prénom de l’opérateur', 'Operator’s full name', 'ऑपरेटर का पूरा नाम', '操作员姓名'],
    ['Non conforme', 'Not OK', 'सही नहीं', '不合格'],
    ['Nouvelle fiche', 'New checklist', 'नई चेकलिस्ट', '新建检查表'],
    ['Nouvelle fiche de pré-démarrage', 'New pre-start checklist', 'नई प्री-स्टार्ट चेकलिस्ट', '新建开机前检查表'],
    ['OK', 'OK', 'ठीक', '确定'],
    ['Opérateur', 'Operator', 'ऑपरेटर', '操作员'],
    ['Ouvrez l’appli une première fois avec du réseau pour la charger sur ce téléphone.', 'Open the app once with network to load it on this phone.', 'इस फ़ोन पर ऐप लोड करने के लिए इसे एक बार नेटवर्क के साथ खोलें।', '请在有网络时先打开一次应用，以便加载到此手机。'],
    ['PAS BON', 'NOT GOOD', 'ठीक नहीं', '不正常'],
    ['PAS CONCERNÉ', 'NOT APPLICABLE', 'लागू नहीं', '不适用'],
    ['PASSER', 'SKIP', 'छोड़ें', '跳过'],
    ['PRENDRE UNE PHOTO', 'TAKE A PHOTO', 'फ़ोटो लें', '拍照'],
    ['Pas bon. Prends une photo du problème, puis appuie sur suivant.', 'Not good. Take a photo of the problem, then press next.', 'ठीक नहीं। समस्या की फ़ोटो लो, फिर आगे दबाओ।', '不正常。请拍下问题的照片，然后点“下一步”。'],
    ['Pas de réseau', 'No network', 'नेटवर्क नहीं है', '没有网络'],
    ['Pas de réseau : réessayez.', 'No network: try again.', 'नेटवर्क नहीं है: फिर से कोशिश करें।', '没有网络：请重试。'],
    ['Personne extérieure (sous-traitant, visiteur)', 'Outside person (subcontractor, visitor)', 'बाहरी व्यक्ति (सब-कॉन्ट्रैक्टर, आगंतुक)', '外部人员（分包商、访客）'],
    ['Personnel de l’entreprise', 'Company staff', 'कंपनी का कर्मचारी', '本公司员工'],
    ['Photo du défaut', 'Photo of the defect', 'ख़राबी की फ़ोटो', '问题照片'],
    ['Photo du problème : {p}', 'Photo of the problem: {p}', 'समस्या की फ़ोटो: {p}', '问题照片：{p}'],
    ['Photo illisible : réessayer', 'Unreadable photo: try again', 'फ़ोटो पढ़ी नहीं जा सकी: फिर से लें', '照片无法读取：请重拍'],
    ['Photo prise. Appuie sur suivant.', 'Photo taken. Press next.', 'फ़ोटो ले ली गई। आगे दबाओ।', '照片已拍好。请点“下一步”。'],
    ['Plus de place pour un nouveau téléphone dans l’abonnement de l’entreprise : demandez au chef d’en libérer un.', 'No room for a new phone in the company’s subscription: ask the supervisor to free one.', 'कंपनी की सदस्यता में नए फ़ोन के लिए जगह नहीं है: सुपरवाइज़र से एक फ़ोन हटवाएँ।', '公司订阅中已没有新手机的名额：请主管停用一部手机。'],
    ['Point important', 'Important check', 'ज़रूरी जाँच', '重要检查项'],
    ['Points non conformes :', 'Checks not OK:', 'जो जाँच ठीक नहीं:', '不合格项：'],
    ['Pour les opérateurs qui lisent peu : un point par écran, gros boutons, voix.', 'For operators who read little: one check per screen, big buttons, voice.', 'कम पढ़ने वाले ऑपरेटरों के लिए: हर स्क्रीन पर एक जाँच, बड़े बटन, आवाज़।', '适合阅读较少的操作员：每屏一项，大按钮，语音提示。'],
    ['Prévenez votre responsable.', 'Tell your manager.', 'अपने मैनेजर को बताएँ।', '请告知您的负责人。'],
    ['QUITTER', 'EXIT', 'बाहर निकलें', '退出'],
    ['Qui utilise ce téléphone ?', 'Who uses this phone?', 'यह फ़ोन कौन इस्तेमाल करता है?', '谁使用这部手机？'],
    ['Quitter (la fiche est gardée)', 'Exit (the checklist is kept)', 'बाहर निकलें (चेकलिस्ट सुरक्षित रहेगी)', '退出（检查表会保留）'],
    ['REPRENDRE LA PHOTO', 'RETAKE THE PHOTO', 'फ़ोटो फिर से लें', '重新拍照'],
    ['Recommencer à zéro', 'Start over', 'शुरू से भरें', '重新开始'],
    ['Refusée', 'Refused', 'अस्वीकृत', '被拒绝'],
    ['Regarde le compteur et tape le chiffre. Si tu ne peux pas, appuie sur passer.', 'Look at the meter and type the number. If you cannot, press skip.', 'मीटर देखो और अंक लिखो। अगर नहीं कर सकते, तो छोड़ें दबाओ।', '看仪表，输入读数。如果无法读取，请点“跳过”。'],
    ['Remplie le {d}', 'Filled on {d}', '{d} को भरी गई', '填写于 {d}'],
    ['Reprendre la photo', 'Retake the photo', 'फ़ोटो फिर से लें', '重新拍照'],
    ['Revenir en arrière', 'Go back', 'पीछे जाएँ', '返回上一步'],
    ['Rien en attente : toutes les fiches sont parties.', 'Nothing waiting: all checklists have been sent.', 'कुछ भी बाकी नहीं: सभी चेकलिस्ट भेज दी गईं।', '没有待发送的：所有检查表都已发送。'],
    ['SO', 'N/A', 'N/A', 'N/A'],
    ['SUIVANT', 'NEXT', 'आगे', '下一步'],
    ['Sans objet', 'Not applicable', 'लागू नहीं', '不适用'],
    ['Si c’est bien toi, appuie sur le bouton vert.', 'If it is you, press the green button.', 'अगर यह तुम हो, तो हरा बटन दबाओ।', '如果是你本人，请按绿色按钮。'],
    ['Signature : {r}', 'Signature: {r}', 'हस्ताक्षर: {r}', '签名：{r}'],
    ['Signe d’abord avec ton doigt dans le cadre.', 'First sign with your finger in the box.', 'पहले बॉक्स में उँगली से हस्ताक्षर करो।', '请先用手指在框内签名。'],
    ['Signe d’abord dans le cadre.', 'First sign in the box.', 'पहले बॉक्स में हस्ताक्षर करो।', '请先在框内签名。'],
    ['Signe ici avec ton doigt', 'Sign here with your finger', 'यहाँ उँगली से हस्ताक्षर करो', '请用手指在这里签名'],
    ['Signez avec le doigt dans le cadre.', 'Sign with your finger in the box.', 'बॉक्स में उँगली से हस्ताक्षर करें।', '请用手指在框内签名。'],
    ['Site : {s}', 'Site: {s}', 'साइट: {s}', '工地：{s}'],
    ['Supprimer', 'Delete', 'हटाएँ', '删除'],
    ['TERMINÉ', 'DONE', 'हो गया', '完成'],
    ['Tapez le code à 6 chiffres donné par votre chef, ou scannez le QR code de l’affiche du site. Il n’est demandé qu’une fois sur ce téléphone.', 'Type the 6-digit code given by your supervisor, or scan the QR code on the site poster. It is only asked once on this phone.', 'अपने सुपरवाइज़र से मिला 6 अंकों का कोड लिखें, या साइट के पोस्टर पर लगा QR कोड स्कैन करें। यह इस फ़ोन पर सिर्फ़ एक बार माँगा जाता है।', '输入主管给的6位数代码，或扫描工地海报上的二维码。此手机只需输入一次。'],
    ['Tiret', 'Dash', 'डैश', '短横线'],
    ['Touche ton engin.', 'Tap your machine.', 'अपनी मशीन पर दबाओ।', '点一下你的设备。'],
    ['Tous les points sont conformes ou sans objet : démarrage autorisé.', 'All checks are OK or not applicable: start allowed.', 'सभी जाँच ठीक हैं या लागू नहीं: शुरू करने की अनुमति है।', '所有检查项合格或不适用：允许启动。'],
    ['VALIDER', 'CONFIRM', 'पक्का करें', '确认'],
    ['Valider la fiche', 'Submit the checklist', 'चेकलिस्ट जमा करें', '提交检查表'],
    ['Virgule', 'Comma', 'कॉमा', '逗号'],
    ['Voix : non', 'Voice: off', 'आवाज़: बंद', '语音：关'],
    ['Voix : oui', 'Voice: on', 'आवाज़: चालू', '语音：开'],
    ['Voix de l’appli', 'App voice', 'ऐप की आवाज़', '应用语音'],
    ['Voix en {n}', 'Voice in {n}', '{n} में आवाज़', '{n}语音'],
    ['Votre chef doit d’abord enregistrer ses engins dans l’espace chef.', 'Your supervisor must first register the machines in the supervisor area.', 'आपके सुपरवाइज़र को पहले सुपरवाइज़र पेज में मशीनें दर्ज करनी होंगी।', '您的主管需要先在主管页面登记设备。'],
    ['Votre entreprise', 'Your company', 'आपकी कंपनी', '您的公司'],
    ['Votre nom', 'Your name', 'आपका नाम', '您的姓名'],
    ['Votre nom (facultatif)', 'Your name (optional)', 'आपका नाम (वैकल्पिक)', '您的姓名（选填）'],
    ['Vous êtes chef ?', 'Are you a supervisor?', 'क्या आप सुपरवाइज़र हैं?', '您是主管吗？'],
    ['Zone de signature : signer avec le doigt', 'Signature box: sign with your finger', 'हस्ताक्षर का बॉक्स: उँगली से हस्ताक्षर करें', '签名区：请用手指签名'],
    ['brouillon en cours', 'draft in progress', 'अधूरी चेकलिस्ट', '草稿未完成'],
    ['signature manquante', 'signature missing', 'हस्ताक्षर नहीं है', '缺少签名'],
    ['{c} (nombre)', '{c} (number)', '{c} (संख्या)', '{c}（数字）'],
    ['{n} point(s) critique(s) non conforme(s) : engin interdit de démarrer. Consigner et prévenir la maintenance.', '{n} critical check(s) not OK: the machine must not be started. Lock it out and inform maintenance.', '{n} ज़रूरी जाँच ठीक नहीं: मशीन शुरू करना मना है। लॉक-आउट करें और मेंटेनेंस को बताएँ।', '{n} 项关键检查不合格：设备禁止启动。请上锁挂牌并通知维修。'],
    ['{n} point(s) non conforme(s), aucun critique : démarrage seulement avec l’accord du superviseur.', '{n} check(s) not OK, none critical: start only with the supervisor’s approval.', '{n} जाँच ठीक नहीं, कोई ज़रूरी नहीं: सुपरवाइज़र की अनुमति से ही शुरू करें।', '{n} 项检查不合格，无关键项：须经主管同意才能启动。'],
    ['{n} point(s) sans réponse', '{n} check(s) without an answer', '{n} जाँच का जवाब नहीं दिया', '{n} 项未回答'],
    ['{n} point(s) à contrôler', '{n} check(s) left', '{n} जाँच बाकी', '还剩 {n} 项待检查'],
    ['{n} points', '{n} checks', '{n} जाँच', '{n} 项检查'],
    ['{n} à envoyer', '{n} to send', '{n} भेजना बाकी', '{n} 份待发送'],
    ['À envoyer', 'To send', 'भेजना बाकी', '待发送'],
    ['À écrire une seule fois sur ce téléphone (le chef peut aider).', 'Written only once on this phone (the supervisor can help).', 'इस फ़ोन पर सिर्फ़ एक बार लिखना है (सुपरवाइज़र मदद कर सकते हैं)।', '此手机只需填写一次（主管可以帮忙）。'],
    ['Écouter la consigne', 'Listen to the instruction', 'निर्देश सुनें', '收听提示'],
    ['à remplir : {l}', 'to fill in: {l}', 'भरना बाकी: {l}', '待填写：{l}'],
    // ---------------------------------------------------------------- messages du serveur
    ['Code incorrect : vérifiez le code donné par votre chef', 'Wrong code: check the code given by your supervisor', 'ग़लत कोड: अपने सुपरवाइज़र से मिला कोड जाँचें', '代码错误：请核对主管给的代码'],
    ['Abonnement suspendu : contactez GOOD ENGINEERS pour le renouveler. En attendant, utilisez les fiches papier.', 'Subscription suspended: contact GOOD ENGINEERS to renew it. Meanwhile, use the paper checklists.', 'सदस्यता निलंबित है: नवीनीकरण के लिए GOOD ENGINEERS से संपर्क करें। तब तक काग़ज़ की चेकलिस्ट इस्तेमाल करें।', '订阅已暂停：请联系 GOOD ENGINEERS 续订。在此期间请使用纸质检查表。'],
    ['Ce téléphone n’est plus activé : demandez un nouveau code à votre chef', 'This phone is no longer activated: ask your supervisor for a new code', 'यह फ़ोन अब सक्रिय नहीं है: अपने सुपरवाइज़र से नया कोड माँगें', '此手机已不再激活：请向主管索取新代码'],
    ['Téléphone non activé', 'Phone not activated', 'फ़ोन सक्रिय नहीं है', '手机未激活'],
    ['Trop d’essais : réessayez dans quelques minutes', 'Too many attempts: try again in a few minutes', 'बहुत ज़्यादा कोशिशें: कुछ मिनट बाद फिर कोशिश करें', '尝试次数过多：请几分钟后再试'],
    ['Fiche vide', 'Empty checklist', 'चेकलिस्ट खाली है', '检查表为空'],
    ['Signature invalide', 'Invalid signature', 'हस्ताक्षर मान्य नहीं है', '签名无效'],
    ['Indiquez votre entreprise', 'Enter your company', 'अपनी कंपनी का नाम लिखें', '请填写您的公司名称'],
    ['Engin {n} inconnu : demandez à votre chef de l’enregistrer dans le Prestart', 'Unknown machine {n}: ask your supervisor to register it in the Prestart', 'मशीन {n} दर्ज नहीं है: अपने सुपरवाइज़र से इसे Prestart में दर्ज करवाएँ', '设备 {n} 未登记：请主管在 Prestart 中登记'],
    ['Refusée ({n})', 'Refused ({n})', 'अस्वीकृत ({n})', '被拒绝（{n}）'],
    ['Champ obligatoire : {n}', 'Required field: {n}', 'ज़रूरी जानकारी: {n}', '必填项：{n}'],
    ['Valeur invalide : {n}', 'Invalid value: {n}', 'मान्य मान नहीं: {n}', '数值无效：{n}'],
    ['Nombre invalide : {n}', 'Invalid number: {n}', 'मान्य संख्या नहीं: {n}', '数字无效：{n}'],
    ['Date invalide : {n}', 'Invalid date: {n}', 'मान्य तारीख़ नहीं: {n}', '日期无效：{n}'],
    ['Heure invalide : {n}', 'Invalid time: {n}', 'मान्य समय नहीं: {n}', '时间无效：{n}'],
    // ---------------------------------------------------------------- fiches LV, engin lourd, foreuse
    ['Véhicule léger (LV)', 'Light vehicle (LV)', 'हल्का वाहन (LV)', '轻型车辆（LV）'],
    ['Engin lourd', 'Heavy equipment', 'भारी मशीन', '重型设备'],
    ['Foreuse', 'Drill rig', 'ड्रिल रिग', '钻机'],
    ['Conducteur (nom ; signature)', 'Driver (name; signature)', 'ड्राइवर (नाम; हस्ताक्षर)', '司机（姓名；签名）'],
    ['Conducteur', 'Driver', 'ड्राइवर', '司机'],
    ['HSE / superviseur', 'HSE / supervisor', 'HSE / सुपरवाइज़र', 'HSE / 主管'],
    ['Signature de l’opérateur', 'Operator’s signature', 'ऑपरेटर के हस्ताक्षर', '操作员签名'],
    ['Responsable maintenance', 'Maintenance supervisor', 'मेंटेनेंस प्रभारी', '维修负责人'],
    ['Superviseur / HSE', 'Supervisor / HSE', 'सुपरवाइज़र / HSE', '主管 / HSE'],
    ['Numéro LV', 'LV number', 'LV नंबर', 'LV 编号'],
    ['Immatriculation', 'Registration number', 'रजिस्ट्रेशन नंबर', '车牌号'],
    ['Compteur actuel (km)', 'Current odometer (km)', 'अभी का मीटर (कि.मी.)', '当前里程（公里）'],
    ['Compteur prochaine PM (km)', 'Next service due (km)', 'अगली सर्विस (कि.मी.)', '下次保养里程（公里）'],
    ['Date', 'Date', 'तारीख़', '日期'],
    ['Shift (poste)', 'Shift', 'शिफ़्ट', '班次'],
    ['Jour', 'Day', 'दिन', '白班'],
    ['Nuit', 'Night', 'रात', '夜班'],
    ['Heure de départ', 'Departure time', 'रवाना होने का समय', '出发时间'],
    ['Inspecté par (conducteur)', 'Inspected by (driver)', 'जाँच करने वाला (ड्राइवर)', '检查人（司机）'],
    ['Équipement (n° de parc)', 'Equipment (fleet no.)', 'मशीन (फ़्लीट नंबर)', '设备（编号）'],
    ['Type d’engin', 'Machine type', 'मशीन का प्रकार', '设备类型'],
    ['Pelle', 'Excavator', 'एक्सकेवेटर', '挖掘机'],
    ['Chargeuse', 'Loader', 'लोडर', '装载机'],
    ['Tombereau', 'Dump truck', 'डंप ट्रक', '自卸卡车'],
    ['Bulldozer', 'Bulldozer', 'बुलडोज़र', '推土机'],
    ['Niveleuse', 'Grader', 'ग्रेडर', '平地机'],
    ['Autre', 'Other', 'अन्य', '其他'],
    ['Compteur début (h)', 'Start hour meter (h)', 'शुरुआती घंटा मीटर (घं.)', '开始工时表（小时）'],
    ['Compteur fin (h)', 'End hour meter (h)', 'अंतिम घंटा मीटर (घं.)', '结束工时表（小时）'],
    ['Heure de début', 'Start time', 'शुरू होने का समय', '开始时间'],
    ['Heure de fin', 'End time', 'ख़त्म होने का समय', '结束时间'],
    ['Nom de l’opérateur', 'Operator name', 'ऑपरेटर का नाम', '操作员姓名'],
    ['ID / code foreuse', 'Rig ID / code', 'रिग ID / कोड', '钻机编号'],
    ['Marque / modèle', 'Make / model', 'कंपनी / मॉडल', '品牌 / 型号'],
    ['Méthode', 'Method', 'तरीका', '钻探方式'],
    ['RC', 'RC', 'RC', 'RC'],
    ['DD', 'DD', 'DD', 'DD'],
    ['Production', 'Production', 'प्रोडक्शन', '生产孔'],
    ['Zone / fosse', 'Area / pit', 'क्षेत्र / पिट', '区域 / 采坑'],
    ['Heures moteur', 'Engine hours', 'इंजन घंटे', '发动机工时'],
    ['Date d’inspection', 'Inspection date', 'जाँच की तारीख़', '检查日期'],
    ['Quart / shift', 'Shift', 'शिफ़्ट', '班次'],
    ['Nom opérateur', 'Operator name', 'ऑपरेटर का नाम', '操作员姓名'],
    ['Moteur / mécanique', 'Engine / mechanical', 'इंजन / मैकेनिकल', '发动机 / 机械'],
    ['moteur arrêté, sur sol plat', 'engine off, on level ground', 'इंजन बंद, समतल ज़मीन पर', '发动机熄火，停在平地上'],
    ['Eau de refroidissement', 'Coolant water', 'रेडिएटर का पानी (कूलेंट)', '冷却水'],
    ['Huile moteur', 'Engine oil', 'इंजन ऑयल', '机油'],
    ['Niveau gasoil', 'Diesel level', 'डीज़ल का स्तर', '柴油油位'],
    ['Huile de direction', 'Power steering oil', 'स्टीयरिंग ऑयल', '转向助力油'],
    ['Huile de frein', 'Brake fluid', 'ब्रेक ऑयल', '制动液（刹车油）'],
    ['Niveau carburant', 'Fuel level', 'ईंधन का स्तर', '燃油油位'],
    ['¼', '¼', '¼', '¼'],
    ['½', '½', '½', '½'],
    ['Plein', 'Full', 'भरा', '满'],
    ['Pneus', 'Tyres', 'टायर', '轮胎'],
    ['Frein de stationnement', 'Parking brake', 'पार्किंग ब्रेक (हैंड ब्रेक)', '驻车制动（手刹）'],
    ['Roue de secours', 'Spare wheel', 'स्टेपनी (अतिरिक्त पहिया)', '备胎'],
    ['Bande réfléchissante', 'Reflective tape', 'रिफ़्लेक्टिव टेप', '反光条'],
    ['Fuites sous le véhicule', 'Leaks under the vehicle', 'गाड़ी के नीचे रिसाव', '车底渗漏'],
    ['Batterie et câbles', 'Battery and cables', 'बैटरी और केबल', '蓄电池及电缆'],
    ['Électricité', 'Electrical', 'बिजली', '电气'],
    ['moteur tournant', 'engine running', 'इंजन चालू', '发动机运转'],
    ['Alarme de recul', 'Reversing alarm', 'रिवर्स अलार्म', '倒车报警器'],
    ['Klaxon', 'Horn', 'हॉर्न', '喇叭'],
    ['Phares', 'Headlights', 'हेडलाइट', '前大灯'],
    ['Feux arrière', 'Tail lights', 'पीछे की लाइट', '尾灯'],
    ['Feux stop', 'Brake lights', 'ब्रेक लाइट', '刹车灯'],
    ['Clignotants / détresse', 'Indicators / hazard lights', 'इंडिकेटर / हैज़र्ड लाइट', '转向灯 / 危险警示灯'],
    ['Gyrophare', 'Beacon light', 'बीकन लाइट', '警示灯（旋转灯）'],
    ['Balais d’essuie-glace', 'Wiper blades', 'वाइपर ब्लेड', '雨刮片'],
    ['Rétroviseurs', 'Mirrors', 'मिरर (शीशे)', '后视镜'],
    ['Ceinture de sécurité', 'Seat belt', 'सीट बेल्ट', '安全带'],
    ['Vitres', 'Windows', 'खिड़की के शीशे', '车窗玻璃'],
    ['Radio VHF', 'VHF radio', 'VHF रेडियो', 'VHF 对讲机'],
    ['Documents', 'Documents', 'काग़ज़ात', '证件'],
    ['à bord du véhicule', 'on board the vehicle', 'गाड़ी में', '随车携带'],
    ['Carte grise', 'Vehicle registration', 'गाड़ी का रजिस्ट्रेशन', '行驶证'],
    ['Assurance valide', 'Valid insurance', 'वैध बीमा', '保险有效'],
    ['Visite technique à jour', 'Technical inspection up to date', 'फ़िटनेस जाँच वैध', '车辆年检有效'],
    ['Permis de conduire', 'Driving licence', 'ड्राइविंग लाइसेंस', '驾驶证'],
    ['Urgences', 'Emergencies', 'आपातकाल', '应急'],
    ['équipements obligatoires', 'mandatory equipment', 'ज़रूरी उपकरण', '必备设备'],
    ['Premiers secours', 'First aid', 'प्राथमिक उपचार', '急救用品'],
    ['Extincteur', 'Fire extinguisher', 'अग्निशामक (फ़ायर एक्सटिंग्विशर)', '灭火器'],
    ['Triangle de signalisation', 'Warning triangle', 'चेतावनी त्रिकोण', '三角警示牌'],
    ['Trousse à outils', 'Tool kit', 'औज़ार किट', '工具包'],
    ['Cric', 'Jack', 'जैक', '千斤顶'],
    ['Kit anti-pollution', 'Spill kit', 'स्पिल किट', '泄漏应急包'],
    ['Tour de l’engin et niveaux', 'Walk-around and levels', 'मशीन के चारों ओर जाँच और स्तर', '绕机检查及液位'],
    ['moteur arrêté, engin calé', 'engine off, machine chocked', 'इंजन बंद, मशीन को चॉक लगाकर', '发动机熄火，设备已垫轮挡'],
    ['Benne', 'Dump body (tray)', 'डंप बॉडी (ट्रे)', '车斗'],
    ['Pneus / chenilles', 'Tyres / tracks', 'टायर / ट्रैक', '轮胎 / 履带'],
    ['Fuite d’huile', 'Oil leak', 'तेल का रिसाव', '漏油'],
    ['Caméras', 'Cameras', 'कैमरे', '摄像头'],
    ['Huile hydraulique', 'Hydraulic oil', 'हाइड्रोलिक ऑयल', '液压油'],
    ['Liquide de refroidissement', 'Coolant', 'कूलेंट', '冷却液'],
    ['Flexibles hydrauliques', 'Hydraulic hoses', 'हाइड्रोलिक होज़', '液压软管'],
    ['Marches et mains courantes', 'Steps and handrails', 'सीढ़ियाँ और हैंडरेल', '踏步及扶手'],
    ['Graissage', 'Greasing', 'ग्रीसिंग', '加注黄油（润滑）'],
    ['Cabine et commandes', 'Cab and controls', 'केबिन और कंट्रोल', '驾驶室及操控'],
    ['Siège', 'Seat', 'सीट', '座椅'],
    ['Direction', 'Steering', 'स्टीयरिंग', '转向'],
    ['Freins', 'Brakes', 'ब्रेक', '制动（刹车）'],
    ['Essuie-glace', 'Wipers', 'वाइपर', '雨刮'],
    ['Climatisation', 'Air conditioning', 'एयर कंडीशनिंग (AC)', '空调'],
    ['Signalisation et communication', 'Signals and communication', 'सिग्नल और संचार', '信号及通讯'],
    ['Gyrophares', 'Beacon lights', 'बीकन लाइट', '警示灯（旋转灯）'],
    ['Clignotants', 'Indicators', 'इंडिकेटर', '转向灯'],
    ['Klaxons', 'Horns', 'हॉर्न', '喇叭'],
    ['Radio', 'Radio', 'रेडियो', '对讲机'],
    ['Extincteurs', 'Fire extinguishers', 'अग्निशामक (फ़ायर एक्सटिंग्विशर)', '灭火器'],
    ['Kit de soin', 'First aid kit', 'प्राथमिक उपचार किट', '急救箱'],
    ['Arrêt d’urgence', 'Emergency stop', 'इमरजेंसी स्टॉप', '紧急停止'],
    ['Extinction automatique', 'Fire suppression system', 'ऑटोमैटिक फ़ायर सप्रेशन', '自动灭火系统'],
    ['Cales de roue', 'Wheel chocks', 'व्हील चॉक', '轮挡'],
    ['Selon le type d’engin', 'Depending on the machine type', 'मशीन के प्रकार के अनुसार', '按设备类型'],
    ['cocher SO si l’engin n’est pas concerné', 'tick N/A if it does not apply to the machine', 'अगर मशीन पर लागू नहीं तो N/A चुनें', '设备不涉及的请选“不适用”'],
    ['Godet et dents', 'Bucket and teeth', 'बकेट और दाँत', '铲斗及斗齿'],
    ['Pelle, chargeuse', 'Excavator, loader', 'एक्सकेवेटर, लोडर', '挖掘机、装载机'],
    ['Rotation tourelle', 'Swing (slewing)', 'स्विंग (घुमाव)', '上车回转'],
    ['Barre d’articulation', 'Articulation lock bar', 'आर्टिकुलेशन लॉक बार', '铰接锁定杆'],
    ['Ralentisseur', 'Retarder', 'रिटार्डर', '缓速器'],
    ['Lame et ripper', 'Blade and ripper', 'ब्लेड और रिपर', '铲刀及松土器'],
    ['Bull, niveleuse', 'Dozer, grader', 'डोज़र, ग्रेडर', '推土机、平地机'],
    ['Chenilles et galets', 'Tracks and rollers', 'ट्रैक और रोलर', '履带及支重轮'],
    ['Bull, pelle', 'Dozer, excavator', 'डोज़र, एक्सकेवेटर', '推土机、挖掘机'],
    ['Niveaux et fluides', 'Levels and fluids', 'स्तर और तरल', '液位及油液'],
    ['moteur arrêté', 'engine off', 'इंजन बंद', '发动机熄火'],
    ['Absence de fuites', 'No leaks', 'कोई रिसाव नहीं', '无渗漏'],
    ['Huile compresseur', 'Compressor oil', 'कंप्रेसर ऑयल', '空压机油'],
    ['Sécurité et signalisation', 'Safety and signals', 'सुरक्षा और सिग्नल', '安全及信号'],
    ['Arrêts d’urgence', 'Emergency stops', 'इमरजेंसी स्टॉप', '紧急停止按钮'],
    ['Klaxon et alarme de recul', 'Horn and reversing alarm', 'हॉर्न और रिवर्स अलार्म', '喇叭及倒车报警器'],
    ['Gyrophare et feux de travail', 'Beacon and work lights', 'बीकन और वर्क लाइट', '警示灯及工作灯'],
    ['Vitres, rétros, caméras', 'Windows, mirrors, cameras', 'शीशे, मिरर, कैमरे', '玻璃、后视镜、摄像头'],
    ['Cage de rotation', 'Rotation guard (cage)', 'रोटेशन गार्ड (केज)', '回转防护罩'],
    ['Structure et mât de forage', 'Structure and drill mast', 'ढाँचा और ड्रिल मास्ट', '结构及钻塔'],
    ['Fissures mât et châssis', 'Cracks in mast and frame', 'मास्ट और चेसिस में दरारें', '钻塔及机架裂纹'],
    ['Tête de rotation', 'Rotation head', 'रोटेशन हेड', '动力头'],
    ['Glissières, patins', 'Slides, wear pads', 'स्लाइड, वियर पैड', '滑轨、耐磨垫'],
    ['Vérins de calage et mât', 'Levelling jacks and mast rams', 'लेवलिंग जैक और मास्ट सिलेंडर', '调平支腿及钻塔油缸'],
    ['Attaches anti-fouet', 'Whip checks', 'व्हिप चेक (होज़ सेफ़्टी क्लिप)', '防甩绳（软管安全扣）'],
    ['Éléments de levage et traction', 'Lifting and pulling parts', 'उठाने और खींचने के पुर्ज़े', '起吊及牵引部件'],
    ['Câbles métalliques', 'Wire ropes', 'वायर रोप', '钢丝绳'],
    ['Poulies et serre-câbles', 'Sheaves and rope clips', 'पुली (शीव) और रोप क्लिप', '滑轮及绳卡'],
    ['Crochets et linguets', 'Hooks and safety latches', 'हुक और सेफ़्टी लैच', '吊钩及防脱扣'],
    ['Chaînes de traction', 'Pull-down chains', 'पुल-डाउन चेन', '加压链条'],
    ['Mâchoires et dévisseur', 'Breakout jaws and wrench', 'ब्रेकआउट जॉ और रिंच', '夹持器及拧卸器'],
    ['Élingues et manilles', 'Slings and shackles', 'स्लिंग और शैकल', '吊带及卸扣'],
    ['Train de roulement / porteur', 'Undercarriage / carrier', 'अंडरकैरिज / कैरियर', '底盘 / 行走机构'],
    ['Chenilles', 'Tracks', 'ट्रैक', '履带'],
    ['Frein de parc et d’urgence', 'Parking and emergency brake', 'पार्किंग और इमरजेंसी ब्रेक', '驻车及紧急制动'],
    ['Débris dans le train', 'Debris in the undercarriage', 'अंडरकैरिज में मलबा', '底盘杂物'],
    ['Marches et garde-corps', 'Steps and guardrails', 'सीढ़ियाँ और रेलिंग', '踏步及护栏'],
    ['Aire de forage et outils', 'Drilling area and tools', 'ड्रिलिंग क्षेत्र और औज़ार', '钻场及钻具'],
    ['Plateforme balisée', 'Drill pad barricaded', 'ड्रिल पैड की घेराबंदी', '钻场已设警戒'],
    ['Aucune ligne électrique', 'No overhead power lines', 'ऊपर बिजली की कोई लाइन नहीं', '上方无电线'],
    ['Tiges et filetages', 'Rods and threads', 'रॉड और थ्रेड', '钻杆及螺纹'],
    ['Taillant / marteau', 'Bit / hammer', 'बिट / हैमर', '钻头 / 冲击器'],
    ['Lubrificateur', 'Lubricator', 'लुब्रिकेटर', '注油器'],
    ['Abattage poussières', 'Dust suppression', 'धूल नियंत्रण', '降尘'],
    ['Selon la méthode', 'Depending on the method', 'तरीके के अनुसार', '按钻探方式'],
    ['cocher SO pour les autres méthodes', 'tick N/A for the other methods', 'दूसरे तरीकों के लिए N/A चुनें', '其他钻探方式请选“不适用”'],
    ['Cyclone', 'Cyclone', 'साइक्लोन', '旋流器'],
    ['Forage RC', 'RC drilling', 'RC ड्रिलिंग', 'RC 反循环钻进'],
    ['Séparateur (splitter)', 'Splitter', 'स्प्लिटर', '分样器'],
    ['Pompe à boue', 'Mud pump', 'मड पंप', '泥浆泵'],
    ['Carottage DD', 'DD core drilling', 'DD कोर ड्रिलिंग', 'DD 岩芯钻探'],
    ['Tube carottier', 'Core barrel', 'कोर बैरल', '岩芯管'],
    ['Carrousel de tiges', 'Rod carousel', 'रॉड कैरोसेल', '钻杆架'],
    ['Plan de foration', 'Drill plan', 'ड्रिल प्लान', '钻孔设计'],
    // étiquette QR collée sur l'engin
    ['Étiquette de l’engin lue. Activez d’abord ce téléphone avec le code du site (affiche QR du site, ou code donné par votre chef) : la fiche de l’engin s’ouvrira ensuite.', 'Machine label read. First activate this phone with the site code (site QR poster, or code from your supervisor): the machine checklist will open next.', 'मशीन का लेबल पढ़ लिया गया। पहले साइट कोड से यह फ़ोन सक्रिय करें (साइट का QR पोस्टर, या सुपरवाइज़र से मिला कोड): उसके बाद मशीन की चेकलिस्ट खुलेगी।', '已读取设备标签。请先用工地代码激活此手机（工地二维码海报，或主管给的代码）：之后会打开该设备的检查表。'],
    ['Recherche de l’engin…', 'Looking for the machine…', 'मशीन खोजी जा रही है…', '正在查找设备…'],
    ['Engin pas trouvé sur ce téléphone', 'Machine not found on this phone', 'इस फ़ोन पर मशीन नहीं मिली', '此手机上找不到该设备'],
    ['Choisir l’engin dans la liste', 'Choose the machine from the list', 'सूची से मशीन चुनें', '从列表中选择设备'],
    ['Cet engin n’est pas dans la liste de ce téléphone. Avec du réseau, la liste se met à jour : scannez de nouveau l’étiquette, ou choisissez l’engin dans la liste.', 'This machine is not in this phone’s list. With network, the list updates itself: scan the label again, or choose the machine from the list.', 'यह मशीन इस फ़ोन की सूची में नहीं है। नेटवर्क मिलने पर सूची अपने-आप अपडेट होती है: लेबल फिर से स्कैन करें, या सूची से मशीन चुनें।', '此设备不在本手机的列表中。有网络时列表会自动更新：请重新扫描标签，或从列表中选择设备。'],
    ['L’engin {n} est retiré du service : prévenez votre chef.', 'Machine {n} is out of service: tell your supervisor.', 'मशीन {n} सेवा से हटा दी गई है: अपने सुपरवाइज़र को बताएँ।', '设备 {n} 已停用：请通知主管。'],
    ['L’engin {n} est enregistré sur le site {s}. Demandez à votre chef de le rattacher à votre site, ou scannez l’affiche QR du site {s}.', 'Machine {n} is registered on site {s}. Ask your supervisor to move it to your site, or scan the QR poster of site {s}.', 'मशीन {n} साइट {s} पर दर्ज है। अपने सुपरवाइज़र से इसे अपनी साइट पर जोड़ने को कहें, या साइट {s} का QR पोस्टर स्कैन करें।', '设备 {n} 登记在工地 {s}。请主管把它转到您的工地，或扫描工地 {s} 的二维码海报。'],
    ['Cette étiquette n’est pas celle d’un engin de votre entreprise.', 'This label is not for a machine of your company.', 'यह लेबल आपकी कंपनी की किसी मशीन का नहीं है।', '此标签不属于贵公司的设备。'],
    ['Engin pas trouvé.', 'Machine not found.', 'मशीन नहीं मिली।', '找不到设备。'],
    ['Engin scanné : {n}', 'Scanned machine: {n}', 'स्कैन की गई मशीन: {n}', '已扫描设备：{n}'],
  ];
  const DICO = { en: {}, hi: {}, zh: {} };
  for (const [fr, en, hi, zh] of TEXTES) { DICO.en[fr] = en; DICO.hi[fr] = hi; DICO.zh[fr] = zh; }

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
