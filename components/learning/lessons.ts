type Copy = [title: string, scenario: string, first: string, second: string, explanation: string, takeaway: string];
export type Lesson = {
  id:string; source:string; url:string; correct:0|1; en:Copy; hi:Copy;
};

export const lessons: Lesson[] = [
  {
    id:"cycle", source:"NHS", url:"https://www.nhs.uk/conditions/periods/fertility-in-the-menstrual-cycle/", correct:0,
    en:["Counting cycle days","Riya’s period starts on 4 May and ends on 8 May. Which date should she mark as day one?","4 May","8 May","The first day of bleeding in a period starts a new cycle. The cycle ends the day before the next period begins.","Try it again. If the next period starts on 2 June, 2 June becomes the new day one."],
    hi:["चक्र का पहला दिन","रिया की माहवारी 4 मई को शुरू हुई और 8 मई को खत्म हुई। चक्र का पहला दिन कौन सा है?","4 मई","8 मई","माहवारी शुरू होने का दिन ही चक्र का पहला दिन है। चक्र अगली माहवारी शुरू होने से एक दिन पहले खत्म होता है।","अगर अगली माहवारी 2 जून को शुरू हो, तो 2 जून नए चक्र का पहला दिन होगा।"]
  },
  {
    id:"anaemia", source:"WHO", url:"https://www.who.int/news-room/fact-sheets/detail/anaemia", correct:1,
    en:["Fatigue and anaemia","Meera has felt tired all week. Can her energy diary alone tell her she has anaemia?","Yes, a week is enough","No, the cause is still unclear","Fatigue has many possible causes. Anaemia involves a lower than normal red blood cell count or haemoglobin level. A clinician can check this with a blood test.","If fatigue continues, describe when it started and how it affects everyday tasks at your appointment."],
    hi:["थकान और एनीमिया","मीरा को पूरे हफ़्ते थकान रही। क्या सिर्फ़ ऊर्जा की डायरी से एनीमिया की पुष्टि हो सकती है?","हाँ, एक हफ़्ता काफ़ी है","नहीं, वजह अभी साफ़ नहीं है","थकान की कई वजहें हो सकती हैं। एनीमिया में लाल रक्त कोशिकाएँ या हीमोग्लोबिन सामान्य से कम होते हैं। डॉक्टर खून की जाँच से इसका पता लगा सकते हैं।","थकान बनी रहे तो डॉक्टर को बताएँ कि यह कब शुरू हुई और रोज़ के कामों पर इसका क्या असर पड़ा।"]
  },
  {
    id:"pcos",source:"WHO",url:"https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome",correct:1,
    en:["Irregular periods and PCOS","A calendar shows that the gaps between periods vary. What does this tell us?","It confirms PCOS","It shows a change worth discussing","Irregular periods can occur with polycystic ovary syndrome (PCOS). A clinician looks for other signs and considers other causes before making a diagnosis.","Bring your cycle dates and ask what else could explain the change."],
    hi:["अनियमित माहवारी और पीसीओएस","दो माहवारियों के बीच का अंतर बदल रहा है। सिर्फ़ तारीखों से क्या पता चलता है?","पीसीओएस की पुष्टि हो गई","बदलाव दिखा है जिस पर बात कर सकते हैं","पॉलीसिस्टिक ओवरी सिंड्रोम (पीसीओएस) में माहवारी अनियमित हो सकती है। डॉक्टर दूसरे लक्षण और संभावित कारण भी देखते हैं।","अपनी तारीखें साथ ले जाएँ और पूछें कि इस बदलाव की और क्या वजह हो सकती है।"]
  },
  {
    id:"pain",source:"WHO",url:"https://www.who.int/news-room/fact-sheets/detail/endometriosis",correct:0,
    en:["When pain interrupts life","Period pain keeps Asha home from school. What would help her explain it at a visit?","When it hurts and what she misses","Only the date her period ended","Severe period pain can affect school, sleep and work. Endometriosis is one possible cause. The effect on daily life is useful information for a clinician.","If pain disrupts daily activities, seek care. You can say, “I missed two classes because of the pain.”"],
    hi:["दर्द और रोज़मर्रा की ज़िंदगी","माहवारी के दर्द की वजह से आशा स्कूल नहीं जा पाती। डॉक्टर को क्या बताना उपयोगी होगा?","दर्द कब होता है और कौन से काम छूटते हैं","सिर्फ़ माहवारी खत्म होने की तारीख","तेज़ दर्द पढ़ाई, नींद और काम पर असर डाल सकता है। एंडोमेट्रियोसिस इसकी एक संभावित वजह है। रोज़मर्रा की मुश्किलें बताने से डॉक्टर को समझने में मदद मिलती है।","दर्द से रोज़ के काम रुकते हैं तो डॉक्टर से मिलें। जैसे, “दर्द की वजह से मेरी दो कक्षाएँ छूट गईं।”"]
  },
  {
    id:"discharge",source:"NHS",url:"https://www.nhs.uk/symptoms/vaginal-discharge/",correct:1,
    en:["Changes in discharge","Sam notices a new strong smell and itching. What is a useful next step?","Guess the cause from colour alone","Ask a health professional about the change","Vaginal discharge is common. A change in smell, texture or colour, especially with itching or pain, can have different causes.","Describe what is different from usual and when it started. Seek medical advice for these changes."],
    hi:["योनि स्राव में बदलाव","सिया को नई तेज़ गंध और खुजली महसूस होती है। अब क्या करना बेहतर होगा?","सिर्फ़ रंग देखकर वजह तय करना","बदलाव के बारे में डॉक्टर से पूछना","योनि से स्राव होना आम है। गंध, गाढ़ेपन या रंग में बदलाव और साथ में खुजली या दर्द की कई वजहें हो सकती हैं।","बताएँ कि पहले से क्या अलग है और कब से है। ऐसे बदलावों पर डॉक्टर से सलाह लें।"]
  },
  {
    id:"visit",source:"NHM India · हिन्दी",url:"https://nhm.gov.in/images/pdf/programmes/child-health/Manual-Formats-CH/India-MCP-Card-Hindi.pdf#page=5",correct:0,
    en:["Preparing for a pregnancy visit","Neha is getting ready for a pregnancy check-up. What can help her care team review earlier visits?","Her Mother and Child Protection card and questions","Only a due date from an app","India’s Mother and Child Protection card has space for antenatal checks. It helps keep information from different visits together.","Bring the card if you have one. Ask what was recorded and when to come back."],
    hi:["गर्भावस्था में जाँच","नेहा गर्भावस्था की जाँच के लिए जा रही हैं। पिछली जाँचों की जानकारी देने में क्या मदद करेगा?","मातृ एवं बाल सुरक्षा कार्ड और अपने सवाल","केवल ऐप में दिखी प्रसव की तारीख","मातृ एवं बाल सुरक्षा कार्ड में गर्भावस्था की जाँचों की जानकारी दर्ज की जाती है। इससे अलग-अलग मुलाकातों की जानकारी साथ रहती है।","कार्ड है तो साथ ले जाएँ। पूछें कि आज क्या दर्ज हुआ और अगली बार कब आना है।"]
  },
  {
    id:"kit",source:"UNICEF",url:"https://www.unicef.org/media/91341/file/UNICEF-Guidance-menstrual-health-hygiene-2019.pdf",correct:1,
    en:["A period kit for school","Tara is packing for a school trip. What makes a period kit useful?","Picking the same product as friends","A familiar product, spares and a plan for changing","Comfort, access to water and privacy matter when choosing menstrual products. Different products have different care instructions.","Check where you can wash your hands and change privately. Plan how to carry or dispose of used materials."],
    hi:["स्कूल के लिए माहवारी किट","तारा स्कूल की यात्रा के लिए बैग तैयार कर रही है। उसकी किट में क्या काम आएगा?","वही सामान जो सहेलियाँ इस्तेमाल करती हैं","अपनी पसंद का सामान, अतिरिक्त सामग्री और बदलने की योजना","माहवारी के उत्पाद चुनते समय आराम, पानी और निजी जगह का ध्यान रखें। अलग उत्पादों की देखभाल के तरीके अलग होते हैं।","पता करें कि हाथ कहाँ धो सकती हैं और सामान कहाँ बदल सकती हैं। इस्तेमाल की गई सामग्री रखने या फेंकने का तरीका भी सोचें।"]
  },
  {
    id:"fertility",source:"NHS",url:"https://www.nhs.uk/conditions/periods/fertility-in-the-menstrual-cycle/",correct:0,
    en:["Reading a fertility calendar","A calendar highlights one day for ovulation. What does that mark mean?","An estimate based on dates","Proof that ovulation happened","Ovulation is the release of an egg. Its timing can vary, and a calendar cannot verify the exact day.","A predicted date alone cannot tell you which days are safe for avoiding pregnancy."],
    hi:["ओव्यूलेशन का कैलेंडर","कैलेंडर में ओव्यूलेशन के लिए एक दिन दिखता है। इसका क्या मतलब है?","तारीखों के आधार पर अनुमान","उस दिन ओव्यूलेशन होने की पुष्टि","अंडाशय से अंडा निकलने को ओव्यूलेशन कहते हैं। इसका समय बदल सकता है। सिर्फ़ कैलेंडर से सही दिन की पुष्टि नहीं होती।","गर्भधारण से बचने के लिए केवल अनुमानित तारीख के आधार पर किसी दिन को सुरक्षित न मानें।"]
  }
];
