    // =========================================================
    // SABİTLER: Dersler, Deneme Yapıları, Koçluk Şablonları
    // =========================================================
    const DEFAULT_SUPABASE_URL = "https://ttrindzvjrwmypjttlyg.supabase.co";
    const DEFAULT_SUPABASE_KEY = "sb_publishable_s7zZ0dM6GgHPV6acO7Kiiw_mflTAPXI";

    const LGS_SUBJECTS = ["Matematik", "Fen Bilimleri", "Türkçe", "Paragraf", "İnkılap Tarihi", "Din Kültürü", "İngilizce"];
    const YKS_SUBJECTS = [
      "TYT Türkçe", "Paragraf", "TYT Matematik", "TYT Fen", "TYT Sosyal",
      "AYT Matematik", "AYT Fizik", "AYT Kimya", "AYT Biyoloji", "AYT Edebiyat-Sosyal"
    ];
    const ALL_SUBJECTS_COMBINED = Array.from(new Set([...LGS_SUBJECTS, ...YKS_SUBJECTS]));

    const SUBJECT_SHORT = {
      "Matematik": "Mat",
      "Fen Bilimleri": "Fen",
      "Türkçe": "Tür",
      "Paragraf": "Par",
      "İnkılap Tarihi": "İnk",
      "Din Kültürü": "Din",
      "İngilizce": "İng",
      "TYT Türkçe": "TYT Tür",
      "TYT Matematik": "TYT Mat",
      "TYT Fen": "TYT Fen",
      "TYT Sosyal": "TYT Sos",
      "AYT Matematik": "AYT Mat",
      "AYT Fizik": "AYT Fiz",
      "AYT Kimya": "AYT Kim",
      "AYT Biyoloji": "AYT Bio",
      "AYT Edebiyat-Sosyal": "AYT Edb/Sos"
    };

    const LGS_EXAM_SUBJECTS = [
      { key: "Türkçe", max: 20 },
      { key: "İnkılap Tarihi", max: 10 },
      { key: "Din Kültürü", max: 10 },
      { key: "İngilizce", max: 10 },
      { key: "Matematik", max: 20 },
      { key: "Fen Bilimleri", max: 20 }
    ];

    const TYT_EXAM_SUBJECTS = [
      { key: "TYT Türkçe", max: 40 },
      { key: "TYT Sosyal", max: 20 },
      { key: "TYT Matematik", max: 40 },
      { key: "TYT Fen", max: 20 }
    ];

    const AYT_EXAM_SUBJECTS = [
      { key: "AYT Matematik", max: 40, fields: ["SAY", "EA"] },
      { key: "AYT Fizik", max: 14, fields: ["SAY"] },
      { key: "AYT Kimya", max: 13, fields: ["SAY"] },
      { key: "AYT Biyoloji", max: 13, fields: ["SAY"] },
      { key: "AYT Edebiyat-Sosyal", max: 40, fields: ["EA", "SOZ"] }
    ];


    // =========================================================
    // KADEMELER (5.–12. sınıf): ORTA (5–7) • LGS (8) • LISE (9–11) • YKS (12 / mezun)
    // =========================================================
    const TRACKS = ["ORTA", "LGS", "LISE", "YKS"];
    const TRACK_LABELS = { ORTA: "Ortaokul (5–7. sınıf)", LGS: "LGS (8. sınıf)", LISE: "Lise (9–11. sınıf)", YKS: "YKS (12. sınıf / mezun)" };
    const TRACK_SHORT = { ORTA: "Ortaokul", LGS: "LGS", LISE: "Lise", YKS: "YKS" };
    const ORTA_SUBJECTS = ["Matematik", "Fen Bilimleri", "Türkçe", "Paragraf", "Sosyal Bilgiler", "İngilizce", "Din Kültürü"];
    const LISE_SUBJECTS = ["Matematik", "Fizik", "Kimya", "Biyoloji", "Türk Dili ve Edebiyatı", "Paragraf", "Tarih", "Coğrafya", "Felsefe", "İngilizce", "Din Kültürü"];
    const ORTA_EXAM_SUBJECTS = [
      { key: "Türkçe", max: 20 }, { key: "Sosyal Bilgiler", max: 10 }, { key: "Din Kültürü", max: 10 },
      { key: "İngilizce", max: 10 }, { key: "Matematik", max: 20 }, { key: "Fen Bilimleri", max: 20 }
    ];
    // Sınıf düzeyine göre başlangıç konu listeleri (öğretmen kitap eklerken düzenleyebilir / yeni konu ekleyebilir)
    const GRADE_TOPICS = {
      5: {
        "Matematik": ["Doğal Sayılar", "Doğal Sayılarla İşlemler", "Kesirler", "Kesirlerle İşlemler", "Ondalık Gösterim", "Yüzdeler", "Temel Geometrik Kavramlar", "Üçgenler ve Dörtgenler", "Veri Toplama ve Değerlendirme", "Uzunluk ve Zaman Ölçme", "Alan Ölçme", "Geometrik Cisimler"],
        "Fen Bilimleri": ["Güneş, Dünya ve Ay", "Canlılar Dünyası", "Kuvvetin Ölçülmesi ve Sürtünme", "Madde ve Değişim", "Işığın Yayılması", "İnsan ve Çevre", "Elektrik Devre Elemanları"]
      },
      6: {
        "Matematik": ["Doğal Sayılarla İşlemler", "Çarpanlar ve Katlar", "Kümeler", "Tam Sayılar", "Kesirlerle İşlemler", "Ondalık Gösterim", "Oran", "Cebirsel İfadeler", "Veri Toplama ve Değerlendirme", "Açılar", "Alan Ölçme", "Çember", "Geometrik Cisimler", "Sıvı Ölçme"],
        "Fen Bilimleri": ["Güneş Sistemi ve Tutulmalar", "Vücudumuzdaki Sistemler", "Kuvvet ve Hareket", "Madde ve Isı", "Ses ve Özellikleri", "Vücudumuzdaki Sistemler ve Sağlığı", "Elektriğin İletimi"]
      },
      7: {
        "Matematik": ["Tam Sayılarla İşlemler", "Rasyonel Sayılar", "Rasyonel Sayılarla İşlemler", "Cebirsel İfadeler", "Eşitlik ve Denklem", "Oran ve Orantı", "Yüzdeler", "Doğrular ve Açılar", "Çokgenler", "Çember ve Daire", "Veri Analizi", "Cisimlerin Farklı Yönlerden Görünümleri"],
        "Fen Bilimleri": ["Güneş Sistemi ve Ötesi", "Hücre ve Bölünmeler", "Kuvvet ve Enerji", "Saf Madde ve Karışımlar", "Işığın Madde ile Etkileşimi", "Canlılarda Üreme, Büyüme ve Gelişme", "Elektrik Devreleri"]
      },
      9: {
        "Matematik": ["Mantık", "Kümeler", "Denklemler ve Eşitsizlikler", "Üçgenler", "Veri"],
        "Fizik": ["Fizik Bilimine Giriş", "Madde ve Özellikleri", "Hareket ve Kuvvet", "Enerji", "Isı ve Sıcaklık", "Elektrostatik"],
        "Kimya": ["Kimya Bilimi", "Atom ve Periyodik Sistem", "Kimyasal Türler Arası Etkileşimler", "Maddenin Halleri", "Doğa ve Kimya"],
        "Biyoloji": ["Yaşam Bilimi Biyoloji", "Hücre", "Canlılar Dünyası"]
      },
      10: {
        "Matematik": ["Sayma ve Olasılık", "Fonksiyonlar", "Polinomlar", "İkinci Dereceden Denklemler", "Dörtgenler ve Çokgenler", "Katı Cisimler"],
        "Fizik": ["Elektrik ve Manyetizma", "Basınç ve Kaldırma Kuvveti", "Dalgalar", "Optik"],
        "Kimya": ["Kimyanın Temel Kanunları", "Karışımlar", "Asitler, Bazlar ve Tuzlar", "Kimya Her Yerde"],
        "Biyoloji": ["Hücre Bölünmeleri", "Kalıtımın Genel İlkeleri", "Ekosistem Ekolojisi"]
      },
      11: {
        "Matematik": ["Trigonometri", "Analitik Geometri", "Fonksiyonlarda Uygulamalar", "Denklem ve Eşitsizlik Sistemleri", "Çember ve Daire", "Uzay Geometri", "Olasılık"],
        "Fizik": ["Kuvvet ve Hareket", "Elektrik ve Manyetizma"],
        "Kimya": ["Modern Atom Teorisi", "Gazlar", "Sıvı Çözeltiler ve Çözünürlük", "Kimyasal Tepkimelerde Enerji", "Kimyasal Tepkimelerde Hız", "Kimyasal Tepkimelerde Denge"],
        "Biyoloji": ["İnsan Fizyolojisi", "Komünite ve Popülasyon Ekolojisi"]
      }
    };
    const LEVEL_TOPICS = {
      ORTA: {
        "Türkçe": ["Sözcükte Anlam", "Cümlede Anlam", "Paragraf", "Sözcük Türleri", "Kök ve Ekler", "Yazım Kuralları", "Noktalama İşaretleri", "Metin Türleri", "Söz Sanatları", "Anlatım Bozuklukları"],
        "Sosyal Bilgiler": ["Birey ve Toplum", "Kültür ve Miras", "İnsanlar, Yerler ve Çevreler", "Bilim, Teknoloji ve Toplum", "Üretim, Dağıtım ve Tüketim", "Etkin Vatandaşlık", "Küresel Bağlantılar"],
        "İngilizce": ["Hello / Greetings", "My Town", "Games and Hobbies", "My Daily Routine", "Health", "Movies", "Party Time", "Fitness", "The Animal Shelter", "Festivals"],
        "Din Kültürü": ["Allah İnancı", "Namaz / İbadet", "Kur'an-ı Kerim", "Peygamber ve İlahi Kitaplar", "Ahlaki Davranışlar", "Hz. Muhammed'in Hayatı"]
      },
      LISE: {
        "Türk Dili ve Edebiyatı": ["Edebiyata Giriş", "Hikâye", "Şiir", "Masal / Fabl", "Roman", "Tiyatro", "Biyografi / Otobiyografi", "Mektup / E-posta", "Makale", "Sohbet / Fıkra", "Destan / Efsane", "Divan Edebiyatı", "Halk Edebiyatı", "Dil Bilgisi"],
        "Tarih": ["Tarih ve Zaman", "İnsanlığın İlk Dönemleri", "İlk ve Orta Çağlarda Türk Dünyası", "İslam Medeniyetinin Doğuşu", "Türklerin İslamiyet'i Kabulü", "Beylikten Devlete Osmanlı", "Dünya Gücü Osmanlı", "Değişen Dünya Dengeleri"],
        "Coğrafya": ["Doğa ve İnsan", "Dünya'nın Şekli ve Hareketleri", "Harita Bilgisi", "Atmosfer ve İklim", "Yer'in Yapısı", "Nüfus", "Göç ve Yerleşme", "Ekonomik Faaliyetler", "Bölgeler ve Ülkeler"],
        "Felsefe": ["Felsefeyi Tanıma", "Bilgi Felsefesi", "Varlık Felsefesi", "Ahlak Felsefesi", "Sanat Felsefesi", "Din Felsefesi", "Siyaset Felsefesi", "Bilim Felsefesi"],
        "İngilizce": ["Studying Abroad", "My Environment", "Movies", "Human in Nature", "Inspirational People", "Bridging Cultures", "World Heritage", "Emergency and Health", "Invitations and Celebrations", "Television and Social Media"],
        "Din Kültürü": ["Bilgi ve İnanç", "Din ve İslam", "İslam ve İbadet", "Hz. Muhammed", "Ahlak ve Değerler", "Din, Kültür ve Medeniyet"]
      }
    };

    function isYksFam(t) { return t === "YKS" || t === "LISE"; }
    function gradeFromBranch(br) {
      const b = String(br || "");
      if (/mezun/i.test(b)) return 13;
      const m = b.match(/(\d{1,2})/);
      const g = m ? Number(m[1]) : 0;
      return g >= 5 && g <= 12 ? g : 0;
    }
    function trackForGrade(g) {
      g = Number(g) || 0;
      if (!g) return "";
      if (g <= 7) return "ORTA";
      if (g === 8) return "LGS";
      if (g <= 11) return "LISE";
      return "YKS";
    }
    function studentGrade(s) {
      if (!s) return 0;
      const g = Number(s.grade) || gradeFromBranch(s.branch);
      if (g) return g;
      const t = s.track;
      return t === "LGS" ? 8 : (t === "YKS" ? 12 : 0);
    }
    function gradeLabel(g) { g = Number(g) || 0; return g === 13 ? "Mezun" : (g ? `${g}. sınıf` : "—"); }
    function trackShort(t) { return TRACK_SHORT[t] || t || "—"; }
    function gradeOptionsHtml(sel) {
      return [5, 6, 7, 8, 9, 10, 11, 12, 13].map(g => `<option value="${g}" ${Number(sel) === g ? "selected" : ""}>${gradeLabel(g)}</option>`).join("");
    }
    function trackOptionsHtml(sel) {
      return TRACKS.map(t => `<option value="${t}" ${t === sel ? "selected" : ""}>${TRACK_LABELS[t]}</option>`).join("");
    }

    const HABIT_DAY_LABELS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

    const COACHING_TEMPLATES = {
      paragraf: {
        note: "Son çalışmalarını inceledim. Türkçe ve yeni nesil sorularda okuduğunu anlama hızını artırmak için günlük paragraf rutinini aksatmadan sürdürelim.",
        action: "Her gün süre tutarak en az 25 paragraf sorusu çöz ve yanlışlarını incele."
      },
      yanlis: {
        note: "Çözdüğün soru sayısı güzel ilerliyor; ancak netlere tam yansıması için yapamadığın ve yanlış yaptığın soruları mutlaka geri dönüp tekrar çözmelisin.",
        action: "Hafta boyunca boş/yanlış kalan en az 30 soruyu çözüm videosu/analiziyle tekrar çöz."
      },
      ritim: {
        note: "Son günlerde günlük soru girişlerinde aksama görünüyor. Az da olsa her gün düzenli soru çözmek sınav temposunu korumak için çok kritik.",
        action: "Önümüzdeki 5 gün boyunca günlük soru hedefinin en az %85'ini tamamla."
      },
      deneme: {
        note: "Deneme sınavı performansını inceledim. Süre yönetimini dengelemek için turlama tekniğini uygulayıp zor sorularda fazla vakit kaybetmeyelim.",
        action: "Son denemedeki tüm yanlış soruların kazanım analizini çıkar."
      }
    };
    const STORAGE_KEY = "lgs_yks_yakup_live_v8";

    // =========================================================
    // KADEME / ALAN YARDIMCILARI
    // =========================================================
    function inferStudentTrack(student) {
      if (!student) return "LGS";
      if (TRACKS.includes(student.track)) return student.track;
      const g = Number(student.grade) || gradeFromBranch(student.branch);
      if (g) return trackForGrade(g);
      const b = String(student.branch || "").toUpperCase();
      if (b.includes("YKS") || b.includes("MEZUN")) return "YKS";
      return "LGS";
    }

    function inferStudentFieldType(student) {
      const track = inferStudentTrack(student);
      if (track !== "YKS") return "LGS";
      const ft = String(student?.fieldType || "").toUpperCase();
      if (["SAY", "EA", "SOZ"].includes(ft)) return ft;
      return "SAY";
    }

    function getDailySubjectsForTrack(track) {
      return track === "YKS" ? YKS_SUBJECTS : (track === "LISE" ? LISE_SUBJECTS : (track === "ORTA" ? ORTA_SUBJECTS : LGS_SUBJECTS));
    }

    // ---------------------------------------------------------
    // KONU KATALOĞU & KONU BAZLI EKSİK ANALİZİ
    // ---------------------------------------------------------
    const PARAGRAF_TOPICS = ["Paragrafın Konusu / Başlığı", "Ana Düşünce", "Yardımcı Düşünce", "Paragraf Tamamlama", "Akışı Bozan Cümle", "Paragrafı İkiye Bölme", "Cümle Sıralama", "Anlatım Biçimleri", "Düşünceyi Geliştirme Yolları", "Grafik / Tablo Yorumlama", "Sözel Mantık"];
    const TOPIC_CATALOG = {
      "Matematik": ["Çarpanlar ve Katlar", "Üslü İfadeler", "Kareköklü İfadeler", "Veri Analizi", "Basit Olayların Olma Olasılığı", "Cebirsel İfadeler ve Özdeşlikler", "Doğrusal Denklemler", "Eşitsizlikler", "Üçgenler", "Eşlik ve Benzerlik", "Dönüşüm Geometrisi", "Geometrik Cisimler"],
      "Fen Bilimleri": ["Mevsimler ve İklim", "DNA ve Genetik Kod", "Basınç", "Madde ve Endüstri", "Basit Makineler", "Enerji Dönüşümleri ve Çevre Bilimi", "Elektrik Yükleri ve Elektrik Enerjisi"],
      "Türkçe": ["Sözcükte Anlam", "Cümlede Anlam", "Fiilimsiler", "Cümlenin Ögeleri", "Fiilde Çatı", "Cümle Türleri", "Yazım Kuralları", "Noktalama İşaretleri", "Anlatım Bozuklukları", "Söz Sanatları", "Metin Türleri", "Sözel Mantık"],
      "Paragraf": PARAGRAF_TOPICS,
      "İnkılap Tarihi": ["Bir Kahraman Doğuyor", "Millî Uyanış", "Millî Bir Destan: Ya İstiklal Ya Ölüm", "Atatürkçülük ve Çağdaşlaşan Türkiye", "Demokratikleşme Çabaları", "Atatürk Dönemi Dış Politika", "Atatürk'ün Ölümü ve Sonrası"],
      "Din Kültürü": ["Kader İnancı", "Zekât ve Sadaka", "Din ve Hayat", "Hz. Muhammed'in Örnekliği", "Kur'an-ı Kerim ve Özellikleri"],
      "İngilizce": ["Friendship", "Teen Life", "In the Kitchen", "On the Phone", "The Internet", "Adventures", "Tourism", "Chores", "Science", "Natural Forces"],
      "TYT Türkçe": ["Sözcükte Anlam", "Cümlede Anlam", "Ses Bilgisi", "Yazım Kuralları", "Noktalama İşaretleri", "Sözcük Türleri", "Ekler ve Sözcük Yapısı", "Fiiller, Ek Fiil, Fiilimsi", "Cümlenin Ögeleri", "Cümle Türleri", "Anlatım Bozuklukları"],
      "TYT Matematik": ["Temel Kavramlar", "Sayı Basamakları", "Bölme ve Bölünebilme", "EBOB - EKOK", "Rasyonel Sayılar", "Basit Eşitsizlikler", "Mutlak Değer", "Üslü Sayılar", "Köklü Sayılar", "Çarpanlara Ayırma", "Oran - Orantı", "Denklem Çözme", "Sayı - Kesir Problemleri", "Yaş Problemleri", "Yüzde - Kâr - Zarar", "Karışım Problemleri", "Hareket Problemleri", "İşçi - Havuz Problemleri", "Kümeler", "Fonksiyonlar", "Permütasyon - Kombinasyon", "Olasılık", "Veri - İstatistik", "Polinomlar", "Üçgenler", "Çokgenler ve Dörtgenler", "Çember ve Daire", "Katı Cisimler", "Analitik Geometri"],
      "TYT Fen": ["Fizik: Madde ve Özellikleri", "Fizik: Hareket ve Kuvvet", "Fizik: Enerji", "Fizik: Isı ve Sıcaklık", "Fizik: Elektrostatik", "Fizik: Elektrik Akımı", "Fizik: Optik", "Fizik: Dalgalar", "Kimya: Atom ve Periyodik Sistem", "Kimya: Kimyasal Türler Arası Etkileşimler", "Kimya: Maddenin Halleri", "Kimya: Karışımlar", "Kimya: Asit, Baz ve Tuz", "Biyoloji: Canlıların Ortak Özellikleri", "Biyoloji: Hücre", "Biyoloji: Sınıflandırma", "Biyoloji: Hücre Bölünmeleri", "Biyoloji: Kalıtım", "Biyoloji: Ekoloji"],
      "TYT Sosyal": ["Tarih: İlk Türk Devletleri", "Tarih: İslam Tarihi ve Türk-İslam Devletleri", "Tarih: Osmanlı Devleti", "Tarih: Millî Mücadele", "Tarih: Atatürk İlkeleri", "Coğrafya: Harita Bilgisi", "Coğrafya: İklim", "Coğrafya: Nüfus ve Yerleşme", "Felsefe: Bilgi ve Varlık Felsefesi", "Felsefe: Ahlak Felsefesi", "Din Kültürü"],
      "AYT Matematik": ["Fonksiyonlar", "Polinomlar", "İkinci Dereceden Denklemler", "Eşitsizlikler", "Parabol", "Trigonometri", "Logaritma", "Diziler", "Limit ve Süreklilik", "Türev", "İntegral", "Permütasyon - Olasılık", "Çember ve Daire", "Analitik Geometri", "Dönüşüm Geometrisi"],
      "AYT Fizik": ["Vektörler", "Bağıl Hareket", "Newton'un Hareket Yasaları", "Atışlar", "İş, Güç ve Enerji", "İtme ve Momentum", "Tork ve Denge", "Elektrik Alan ve Potansiyel", "Manyetizma", "İndüksiyon", "Alternatif Akım", "Çembersel Hareket", "Basit Harmonik Hareket", "Dalga Mekaniği", "Atom Fiziği", "Modern Fizik"],
      "AYT Kimya": ["Modern Atom Teorisi", "Gazlar", "Sıvı Çözeltiler", "Tepkimelerde Enerji", "Tepkime Hızı", "Kimyasal Denge", "Asit - Baz Dengesi", "Çözünürlük Dengesi", "Elektrokimya", "Organik Kimya"],
      "AYT Biyoloji": ["Sinir Sistemi", "Endokrin Sistem", "Duyu Organları", "Destek ve Hareket", "Sindirim", "Dolaşım", "Solunum", "Boşaltım", "Üreme", "Genden Proteine", "Fotosentez - Kemosentez", "Hücresel Solunum", "Bitki Biyolojisi", "Komünite ve Popülasyon Ekolojisi"],
      "AYT Edebiyat-Sosyal": ["Şiir Bilgisi", "Edebi Sanatlar", "İslamiyet Öncesi ve Halk Edebiyatı", "Divan Edebiyatı", "Tanzimat Edebiyatı", "Servet-i Fünun", "Millî Edebiyat", "Cumhuriyet Dönemi Edebiyatı", "Tarih", "Coğrafya", "Felsefe Grubu"]
    };

    function getTopicsForSubject(subject, grade) {
      let g = Number(grade) || 0;
      if (!g && currentUser?.role === "student") g = studentGrade(currentUser);
      if (!g && currentUser?.role === "parent") g = studentGrade(getLinkedStudentForParent?.());
      const t = trackForGrade(g);
      if (g && GRADE_TOPICS[g]?.[subject]) return GRADE_TOPICS[g][subject];
      if (t && LEVEL_TOPICS[t]?.[subject]) return LEVEL_TOPICS[t][subject];
      if ((t === "ORTA" || t === "LISE") && subject === "Paragraf") return PARAGRAF_TOPICS;
      if ((t === "ORTA" || t === "LISE") && TOPIC_CATALOG[subject]) return [];
      return TOPIC_CATALOG[subject] || [];
    }

    function normalizeTopicKey(s) {
      return String(s || "").toLocaleLowerCase("tr-TR").replace(/[^0-9a-zçğıöşüâîû]+/gi, " ").trim();
    }

    /** Serbest yazılmış konuyu katalogdaki konuyla eşleştirir ("Özdebir - Üslü İfadeler" → "Üslü İfadeler"). */
    function matchCatalogTopic(subject, raw) {
      const text = normalizeTopicKey(raw);
      if (!text) return "";
      const list = getTopicsForSubject(subject);
      let best = "";
      list.forEach(t => {
        const k = normalizeTopicKey(t.replace(/^(Fizik|Kimya|Biyoloji|Tarih|Coğrafya|Felsefe): /, ""));
        if (k && (text === k || text.includes(k)) && k.length > best.length) best = t;
      });
      return best || String(raw).trim();
    }

    let _cloudFailT = 0, _cloudFailSet = new Set();
    /** Buluttan yükleme hatası: konsola yaz + kullanıcıya (en fazla dakikada bir) görünür uyarı. */
    function cloudLoadFail(label, err) {
      console.error(label, err);
      _cloudFailSet.add(label);
      if (Date.now() - _cloudFailT < 60000) return;
      _cloudFailT = Date.now();
      setTimeout(() => { showNotice(`⚠️ Bazı veriler yüklenemedi (${[..._cloudFailSet].join(", ")}). İnternet bağlantınızı kontrol edip 🔄 Yenile'ye basın.`); _cloudFailSet = new Set(); }, 400);
    }
    function cloudResultsFail(label, ...results) { const e = results.find(r => r && r.error && r.error.code !== "42P01"); if (e) cloudLoadFail(label, e.error); }
    function daysBetween(dateA, dateB) {
      const a = new Date(dateA + "T00:00:00"), b = new Date(dateB + "T00:00:00");
      if (isNaN(a) || isNaN(b)) return 999;
      return Math.round((b - a) / 86400000);
    }

    /**
     * Öğrencinin yanlış defterinden konu bazlı zayıflık listesi.
     * Puan = kaçan soru sayısı × yakınlık (son 30 gün tam, sonrası yarım) × tekrar durumu (pekiştirilen konu %30).
     */
    function computeTopicWeakness(stu) {
      const today = todayStr(0);
      const map = {};
      (stu?.mistakeReviews || []).forEach(m => {
        const topic = matchCatalogTopic(m.subject, m.topic);
        if (!topic) return;
        const key = m.subject + "||" + normalizeTopicKey(topic);
        const cnt = Math.max(1, Number(m.wrongCount) || 1);
        const age = daysBetween(m.addedAt || today, today);
        const recency = age <= 30 ? 1 : 0.5;
        const doneAll = m.d1 && m.d7 && m.d21;
        const weight = cnt * recency * (doneAll ? 0.3 : 1);
        if (!map[key]) map[key] = { subject: m.subject, topic, wrong: 0, entries: 0, score: 0, last: "", pending: 0, reasons: {} };
        const e = map[key];
        e.wrong += cnt; e.entries += 1; e.score += weight;
        if (!doneAll) e.pending += 1;
        if (!e.last || (m.addedAt || "") > e.last) e.last = m.addedAt || "";
        const r = m.reason || "Konu Eksikliği";
        e.reasons[r] = (e.reasons[r] || 0) + cnt;
      });
      return Object.values(map)
        .map(e => ({ ...e, mainReason: Object.entries(e.reasons).sort((a, b) => b[1] - a[1])[0]?.[0] || "" }))
        .sort((a, b) => b.score - a.score || b.wrong - a.wrong);
    }

    function topicWeaknessListHtml(list, opts = {}) {
      const top = list.slice(0, opts.limit || 5);
      if (!top.length) return "";
      const maxScore = Math.max(...top.map(t => t.score), 1);
      return `<div class="topic-weak-list">${top.map((t, i) => {
        const lvl = t.score >= maxScore * 0.66 ? "lvl-high" : (t.score >= maxScore * 0.33 ? "lvl-mid" : "lvl-low");
        const pct = Math.max(8, Math.round((t.score / maxScore) * 100));
        const action = opts.assignFor
          ? `<button type="button" class="chip-btn" onclick="assignTopicTask('${escapeHtml(opts.assignFor)}', ${i})" title="Bu konuyu haftalık koçluk adımına yaz">📌 Ödev ver</button>`
          : (t.pending ? `<span class="pill pill-amber">${t.pending} tekrar bekliyor</span>` : `<span class="pill pill-green">Pekişti</span>`);
        return `
          <div class="topic-weak-row ${lvl}">
            <div class="topic-weak-rank">${i + 1}</div>
            <div>
              <div class="topic-weak-name">${escapeHtml(t.topic)} <span style="font-weight:500; color:var(--muted);">• ${escapeHtml(t.subject)}</span></div>
              <div class="topic-weak-meta">${t.wrong} soru kaçtı • ${t.entries} kayıt • en sık neden: ${escapeHtml(t.mainReason)} • son: ${escapeHtml(t.last || "-")}</div>
              <div class="topic-weak-bar"><span style="width:${pct}%"></span></div>
            </div>
            <div>${action}</div>
          </div>`;
      }).join("")}</div>`;
    }

    function suggestTopicTask(t) {
      const reason = t.mainReason || "";
      if (reason.includes("Süre")) return `${t.subject} – ${t.topic}: süre tutarak 3 x 10 soruluk mini test, yanlışların çözümünü defterine yaz`;
      if (reason.includes("Dikkat")) return `${t.subject} – ${t.topic}: 30 soru, her sorudan sonra işlemi kontrol et; dikkat hatalarını işaretle`;
      if (reason.includes("Yorum")) return `${t.subject} – ${t.topic}: 20 yeni nesil soru + 2 çözüm videosu, çözüm yolunu kendi cümlelerinle yaz`;
      return `${t.subject} – ${t.topic}: konu tekrarı (özet/video) + 30 soru, yanlışları 7 gün sonra yeniden çöz`;
    }

    let detailTopicWeaknessCache = [];
    function assignTopicTask(studentId, idx) {
      if (!currentUser || currentUser.role !== "teacher") return;
      const t = detailTopicWeaknessCache[idx];
      if (!t) return;
      const input = document.getElementById("teacherActionTaskInput");
      const due = document.getElementById("teacherActionDueInput");
      if (input) { input.value = suggestTopicTask(t); input.focus(); }
      if (due && !due.value) due.value = todayStr(7);
      showNotice(`"${t.topic}" görevi forma yazıldı. Düzenleyip "Kaydet" ile öğrenciye gönderebilirsiniz.`);
    }

    function refreshMistakeTopicDatalist() {
      const subSel = document.getElementById("stuMistakeSubjectSelect");
      const dl = document.getElementById("stuMistakeTopicList");
      if (!subSel || !dl) return;
      dl.innerHTML = getTopicsForSubject(subSel.value).map(t => `<option value="${escapeHtml(t)}"></option>`).join("");
    }

    // ---------------------------------------------------------
    // YANLIŞ SORU FOTOĞRAFLARI & TEKRAR ZAMANI GELENLER
    // ---------------------------------------------------------
    const MISTAKE_PHOTO_BUCKET = "mistake-photos";
    const REVIEW_STAGES = [["d1", 1, "1. gün"], ["d7", 7, "7. gün"], ["d21", 21, "21. gün"]];
    const photoUrlCache = {};
    function capCache(obj, max = 150) { const k = Object.keys(obj); const now = Date.now(); k.forEach(x => { if (obj[x]?.exp && obj[x].exp < now) delete obj[x]; }); const k2 = Object.keys(obj); for (let i = 0; i < k2.length - max; i++) delete obj[k2[i]]; }

    function useCloudPhotos() {
      return Boolean(authState.active && supaClient && supaClient.storage);
    }

    /** Fotoğrafı tarayıcıda küçültür (uzun kenar maxDim px, JPEG). */
    function compressImageFile(file, maxDim, quality) {
      return new Promise((resolve, reject) => {
        if (!file || !/^image\//.test(file.type || "")) return reject(new Error("Lütfen bir fotoğraf seçin."));
        if (file.size > 25 * 1024 * 1024) return reject(new Error("Fotoğraf çok büyük (en fazla 25 MB). Daha küçük bir fotoğraf seçin."));
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.width * scale));
          c.height = Math.max(1, Math.round(img.height * scale));
          const ctx = c.getContext("2d");
          ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          const dataUrl = c.toDataURL("image/jpeg", quality);
          c.toBlob(blob => blob ? resolve({ blob, dataUrl }) : reject(new Error("Fotoğraf işlenemedi.")), "image/jpeg", quality);
        };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Fotoğraf okunamadı.")); };
        img.src = url;
      });
    }

    async function attachPhotoToMistake(stu, item, file) {
      if (useCloudPhotos() && navigator.onLine === false) {
        // Çevrimdışı: şimdilik cihazda tut, bağlantı gelince depoya yüklenecek.
        const { dataUrl } = await compressImageFile(file, 1280, 0.72);
        item.photoData = dataUrl;
        queueCloudWrite({ k: `photos:${stu.id}`, type: "photos", studentId: stu.id });
        return;
      }
      if (useCloudPhotos()) {
        const { blob } = await compressImageFile(file, 1280, 0.72);
        const owner = stu.username || stu.studentNo;
        const path = `${owner}/${item.id}_${Date.now()}.jpg`;
        const { error } = await supaClient.storage.from(MISTAKE_PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
        if (error) throw new Error(error.message || "Fotoğraf yüklenemedi.");
        if (item.photoPath) {
          supaClient.storage.from(MISTAKE_PHOTO_BUCKET).remove([item.photoPath]).catch(() => {});
          delete photoUrlCache[item.photoPath];
        }
        item.photoPath = path;
        delete item.photoData;
      } else {
        const localCount = state.students.reduce((a, s) => a + (s.mistakeReviews || []).filter(m => m.photoData).length, 0);
        if (localCount >= 30) throw new Error("Bu cihazda en fazla 30 fotoğraf saklanabiliyor. Eski fotoğraflı yanlışları silin ya da güvenli girişle (bulut) kullanın.");
        const { dataUrl } = await compressImageFile(file, 720, 0.6);
        item.photoData = dataUrl;
      }
    }

    async function getMistakePhotoUrl(item) {
      if (item.photoData) return item.photoData;
      if (!item.photoPath || !useCloudPhotos()) return "";
      const cached = photoUrlCache[item.photoPath];
      if (cached && cached.exp > Date.now()) return cached.url;
      const { data, error } = await supaClient.storage.from(MISTAKE_PHOTO_BUCKET).createSignedUrl(item.photoPath, 3600);
      if (error || !data?.signedUrl) return "";
      photoUrlCache[item.photoPath] = { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 }; capCache(photoUrlCache);
      return data.signedUrl;
    }

    function mistakeHasPhoto(m) { return Boolean(m && (m.photoData || m.photoPath)); }

    function mistakeThumbHtml(stuId, m) {
      if (!mistakeHasPhoto(m)) return "";
      return `<img class="mr-thumb" alt="Soru fotoğrafı" data-mr-photo="${escapeHtml(m.id)}" data-mr-stu="${escapeHtml(stuId)}" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" onclick="openMistakePhoto('${escapeHtml(stuId)}','${escapeHtml(m.id)}')" />`;
    }

    /** Sayfadaki küçük resimleri (imzalı adreslerle) doldurur. */
    async function hydrateMistakeThumbs(root) {
      const imgs = (root || document).querySelectorAll("img[data-mr-photo]");
      for (const img of imgs) {
        const stu = state.students.find(s => s.id === img.dataset.mrStu);
        const m = stu?.mistakeReviews?.find(x => x.id === img.dataset.mrPhoto);
        if (!m) continue;
        const url = await getMistakePhotoUrl(m);
        if (url) img.src = url; else img.alt = "Fotoğraf açılamadı";
      }
    }

    async function openMistakePhoto(stuId, itemId) {
      const stu = state.students.find(s => s.id === stuId);
      const m = stu?.mistakeReviews?.find(x => x.id === itemId);
      if (!m) return;
      const url = await getMistakePhotoUrl(m);
      if (!url) return showNotice("Fotoğraf şu an açılamadı. İnternet bağlantınızı kontrol edin.");
      document.getElementById("photoLightbox")?.remove();
      const box = document.createElement("div");
      box.id = "photoLightbox";
      box.className = "photo-lightbox";
      box.setAttribute("role", "dialog");
      box.innerHTML = `<img src="${escapeHtml(url)}" alt="Soru fotoğrafı" />
        <div class="cap"><strong>${escapeHtml(m.subject)} – ${escapeHtml(m.topic)}</strong>${m.source ? " • " + escapeHtml(m.source) : ""} • ${escapeHtml(m.reason || "")}</div>
        <button type="button" onclick="document.getElementById('photoLightbox')?.remove()">✕ Kapat</button>`;
      box.addEventListener("click", e => { if (e.target === box) box.remove(); });
      document.body.appendChild(box);
    }

    let laterPhotoTargetId = null;
    function pickPhotoForMistake(itemId) {
      laterPhotoTargetId = itemId;
      const inp = document.getElementById("stuMistakePhotoLater");
      if (inp) { inp.value = ""; inp.click(); }
    }

    async function onLaterPhotoChosen(input) {
      const file = input.files && input.files[0];
      if (!file || !laterPhotoTargetId || !currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      const item = stu?.mistakeReviews?.find(m => m.id === laterPhotoTargetId);
      if (!item) return;
      try {
        showNotice("Fotoğraf yükleniyor…");
        await attachPhotoToMistake(stu, item, file);
        saveState();
        upsertCoachingToCloud(stu, ["studentGrowth"]);
        renderStudentMistakeReviewsTable(stu);
        showNotice("Fotoğraf yanlışa eklendi.");
      } catch (e) {
        alert(e.message || "Fotoğraf eklenemedi.");
      } finally {
        laterPhotoTargetId = null;
      }
    }

    /** Sıradaki tekrar aşaması ve tarihi. */
    function nextReviewStage(m) {
      for (const [key, offset, label] of REVIEW_STAGES) {
        if (!m[key]) {
          const due = m.addedAt ? todayStrFrom(m.addedAt, offset) : "";
          return { key, offset, label, due };
        }
      }
      return null;
    }

    function todayStrFrom(dateStr, plusDays) {
      const d = new Date(dateStr + "T12:00:00");
      if (isNaN(d)) return "";
      d.setDate(d.getDate() + plusDays);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }

    function computeDueReviews(stu) {
      const today = todayStr(0);
      return (stu?.mistakeReviews || [])
        .map(m => ({ m, st: nextReviewStage(m) }))
        .filter(x => x.st && x.st.due && x.st.due <= today)
        .sort((a, b) => a.st.due.localeCompare(b.st.due));
    }

    function renderStudentDueReviews(stu) {
      const box = document.getElementById("stuDueReviewsBox");
      if (!box) return;
      const due = computeDueReviews(stu);
      if (!due.length) { box.classList.add("hidden"); box.innerHTML = ""; return; }
      box.classList.remove("hidden");
      const today = todayStr(0);
      box.innerHTML = `<strong><img class="si" src="img/si-takvim.webp?v=4" alt="" /> Bugün tekrar zamanı gelen ${due.length} yanlışın var</strong>
        <div style="font-size:0.8rem; margin-top:2px;">Fotoğrafa bakmadan önce soruyu yeniden çözmeyi dene; sonra "Tekrar ettim" de.</div>
        <div class="due-list">${due.map(({ m, st }) => `
          <div class="due-row">
            ${mistakeThumbHtml(stu.id, m)}
            <div class="due-body">
              <div class="due-title">${escapeHtml(m.subject)} – ${escapeHtml(m.topic)}</div>
              <div class="due-meta">${escapeHtml(st.label)} tekrarı • ${st.due < today ? `<span style="color:var(--danger, #dc2626);">${escapeHtml(st.due)} tarihinden beri bekliyor</span>` : "bugün"}${m.source ? " • " + escapeHtml(m.source) : ""}</div>
            </div>
            <button type="button" class="success" style="padding:6px 10px; min-height:32px;" onclick="toggleMistakeReviewCheck('${escapeHtml(m.id)}', '${st.key}')">✓ Tekrar ettim</button>
          </div>`).join("")}</div>`;
      hydrateMistakeThumbs(box);
    }

    function renderDetailMistakePhotos(stu) {
      const box = document.getElementById("detailMistakePhotosBox");
      if (!box) return;
      const withPhoto = (stu.mistakeReviews || []).filter(mistakeHasPhoto).slice(0, 12);
      const dueCount = computeDueReviews(stu).length;
      if (!withPhoto.length && !dueCount) { box.classList.add("hidden"); box.innerHTML = ""; return; }
      box.classList.remove("hidden");
      box.innerHTML = `<strong>📷 Yanlış Soru Defteri</strong>
        <div style="font-size:0.8rem; color:var(--muted); margin-top:2px;">Fotoğraflı ${withPhoto.length} soru • bugün tekrarı bekleyen ${dueCount} yanlış. Fotoğrafa tıklayınca büyür.</div>
        ${withPhoto.length ? `<div class="mr-gallery">${withPhoto.map(m => `<figure>${mistakeThumbHtml(stu.id, m)}<figcaption>${escapeHtml(m.topic)}<br>${escapeHtml(m.addedAt || "")}</figcaption></figure>`).join("")}</div>` : ""}`;
      hydrateMistakeThumbs(box);
    }

    // ---------------------------------------------------------
    // HAFTALIK ÇALIŞMA PLANI
    // ---------------------------------------------------------
    const WP_DAY_NAMES = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
    let wpWeekOffset = { stu: 0, det: 0, par: 0 };

    function weekMonday(offsetWeeks = 0) {
      const today = todayStr(0);
      const d = new Date(today + "T12:00:00");
      const dow = (d.getDay() + 6) % 7; // Pazartesi = 0
      return todayStrFrom(today, -dow + offsetWeeks * 7);
    }

    function getPlanItems(stu) {
      return Array.isArray(stu?.weeklyPlan?.items) ? stu.weeklyPlan.items : [];
    }

    function solvedOn(stu, date, subject) {
      const log = state.logs.find(l => (l.studentId === stu.id || l.username === stu.username) && l.date === date);
      if (!log) return 0;
      return subject ? (Number(log.counts?.[subject]) || 0) : sumCounts(log.counts);
    }

    /** Plan maddesi tamam mı? (elle işaretlenmiş ya da o gün o dersten hedef kadar soru girilmiş) */
    function planItemDone(stu, it) {
      if (it.done) return true;
      return Number(it.target) > 0 && solvedOn(stu, it.date, it.subject) >= Number(it.target);
    }

    function weekPlanStats(stu, monday) {
      const end = todayStrFrom(monday, 6);
      const items = getPlanItems(stu).filter(it => it.date >= monday && it.date <= end);
      const today = todayStr(0);
      const due = items.filter(it => it.date <= today);
      const done = due.filter(it => planItemDone(stu, it)).length;
      return { items, due: due.length, done, pct: due.length ? Math.round((done / due.length) * 100) : 0 };
    }

    function todayPlanItems(stu) {
      const d = todayStr(0);
      return getPlanItems(stu).filter(it => it.date === d);
    }

    function renderWeeklyPlan(stu, boxId, scope, editable) {
      const box = document.getElementById(boxId);
      if (!box || !stu) return;
      const monday = weekMonday(wpWeekOffset[scope] || 0);
      const today = todayStr(0);
      const { items, due, done, pct } = weekPlanStats(stu, monday);
      const subjects = getDailySubjectsForTrack(inferStudentTrack(stu));
      const days = [...Array(7)].map((_, i) => todayStrFrom(monday, i));
      const weekLabel = `${days[0].slice(8)}.${days[0].slice(5, 7)} – ${days[6].slice(8)}.${days[6].slice(5, 7)}`;

      const dayHtml = days.map((date, i) => {
        const its = items.filter(it => it.date === date);
        const planned = its.reduce((a, it) => a + (Number(it.target) || 0), 0);
        const solved = solvedOn(stu, date);
        return `<div class="wp-day ${date === today ? "is-today" : ""} ${date < today ? "is-past" : ""}">
          <div class="wp-day-head"><span>${WP_DAY_NAMES[i]}${date === today ? " • Bugün" : ""}</span><small>${date.slice(8)}.${date.slice(5, 7)}</small></div>
          ${its.length ? its.map(it => {
            const ok = planItemDone(stu, it);
            const missed = !ok && date < today;
            const got = solvedOn(stu, date, it.subject);
            return `<div class="wp-item ${ok ? "done" : ""} ${missed ? "missed" : ""}">
              ${editable ? `<input type="checkbox" ${ok ? "checked" : ""} ${(!it.done && ok) ? "disabled title='Günlük kayıttan otomatik tamamlandı'" : ""} onchange="togglePlanItem('${scope}','${escapeHtml(stu.id)}','${escapeHtml(it.id)}')" aria-label="Tamamlandı" />` : (ok ? "✅" : (missed ? "⚠️" : "⬜"))}
              <span><strong>${escapeHtml(it.subject)}</strong>${it.topic ? ` – ${escapeHtml(it.topic)}` : ""}${Number(it.target) ? `<br><small>${got}/${Number(it.target)} soru</small>` : ""}${it.by === "teacher" ? ` <small title="Öğretmen ekledi">🧑‍🏫</small>` : ""}</span>
              ${editable ? `<button type="button" class="wp-x" title="Sil" onclick="deletePlanItem('${scope}','${escapeHtml(stu.id)}','${escapeHtml(it.id)}')">✕</button>` : ""}
            </div>`;
          }).join("") : `<div style="font-size:0.76rem; color:var(--muted);">Plan yok</div>`}
          <div class="wp-day-foot">${planned ? `Plan ${planned} • ` : ""}Yapılan ${solved} soru</div>
        </div>`;
      }).join("");

      const form = editable ? `
        <div class="grid" style="margin-top:12px; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); align-items:end;">
          <div><label for="${scope}WpDay">Gün</label><select id="${scope}WpDay">${days.map((d, i) => `<option value="${d}" ${d === today ? "selected" : ""}>${WP_DAY_NAMES[i]} ${d.slice(8)}.${d.slice(5, 7)}</option>`).join("")}</select></div>
          <div><label for="${scope}WpSubject">Ders</label><select id="${scope}WpSubject" onchange="refreshPlanTopicList('${scope}')">${subjects.map(s => `<option>${escapeHtml(s)}</option>`).join("")}</select></div>
          <div><label for="${scope}WpTopic">Konu (isteğe bağlı)</label><input id="${scope}WpTopic" list="${scope}WpTopicList" autocomplete="off" placeholder="Örn: Üslü İfadeler" /><datalist id="${scope}WpTopicList"></datalist></div>
          <div><label for="${scope}WpTarget">Soru hedefi</label><input id="${scope}WpTarget" type="number" min="0" max="300" value="30" inputmode="numeric" /></div>
          <div><button type="button" class="success" style="width:100%;" onclick="addPlanItem('${scope}','${escapeHtml(stu.id)}')">+ Plana ekle</button></div>
        </div>
        <div class="row-actions" style="margin-top:8px;">
          <button type="button" class="chip-btn" onclick="fillPlanFromWeakTopics('${scope}','${escapeHtml(stu.id)}')">🎯 Konu eksiklerimden doldur</button>
          <button type="button" class="chip-btn" onclick="copyLastWeekPlan('${scope}','${escapeHtml(stu.id)}')"><img class="si" src="img/si-kopyala.webp?v=4" alt="" /> Geçen haftayı kopyala</button>
        </div>` : "";

      box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <div class="row-actions" style="margin:0;">
            <button type="button" class="chip-btn" onclick="shiftPlanWeek('${scope}', -1)" aria-label="Önceki hafta">◀</button>
            <strong style="font-size:0.9rem;">${weekLabel}${(wpWeekOffset[scope] || 0) === 0 ? " (bu hafta)" : ""}</strong>
            <button type="button" class="chip-btn" onclick="shiftPlanWeek('${scope}', 1)" aria-label="Sonraki hafta">▶</button>
          </div>
          <span class="pill ${pct >= 80 ? "pill-green" : (pct >= 50 ? "pill-amber" : "pill-blue")}">${items.length ? (due ? `Plana uyum: %${pct} (${done}/${due} madde)` : `${items.length} madde planlandı`) : "Bu hafta için plan yok"}</span>
        </div>
        ${items.length ? `<div class="wp-progress"><span style="width:${pct}%"></span></div>` : ""}
        <div class="wp-grid">${dayHtml}</div>
        ${form}`;
      if (editable) refreshPlanTopicList(scope);
    }

    function refreshPlanTopicList(scope) {
      const sub = document.getElementById(scope + "WpSubject")?.value;
      const dl = document.getElementById(scope + "WpTopicList");
      if (dl) dl.innerHTML = getTopicsForSubject(sub).map(t => `<option value="${escapeHtml(t)}"></option>`).join("");
    }

    function planActorAllowed(stuId) {
      if (!currentUser) return false;
      if (currentUser.role === "student") return currentUser.id === stuId;
      return currentUser.role === "teacher";
    }

    function savePlanAndRerender(stu, scope) {
      // Eski haftaları buda (son 5 hafta kalır)
      const cutoff = weekMonday(-4);
      stu.weeklyPlan = { items: getPlanItems(stu).filter(it => it.date >= cutoff), updatedAt: nowTrTimestamp() };
      saveState();
      upsertCoachingToCloud(stu, ["plan"]);
      rerenderPlanScope(stu, scope);
    }

    function rerenderPlanScope(stu, scope) {
      if (scope === "stu") { renderWeeklyPlan(stu, "stuWeeklyPlanBox", "stu", true); }
      else if (scope === "det") { renderWeeklyPlan(stu, "detailWeeklyPlanBox", "det", true); }
      else if (scope === "par") { renderWeeklyPlan(stu, "parentWeeklyPlanBox", "par", false); }
    }

    function shiftPlanWeek(scope, delta) {
      wpWeekOffset[scope] = Math.max(-4, Math.min(2, (wpWeekOffset[scope] || 0) + delta));
      const stu = scope === "stu" ? state.students.find(s => s.id === currentUser?.id)
        : scope === "det" ? state.students.find(s => s.id === detailTargetStudentId)
        : getLinkedStudentForParent();
      if (stu) rerenderPlanScope(stu, scope);
    }

    function addPlanItem(scope, stuId) {
      if (!planActorAllowed(stuId)) return;
      const stu = state.students.find(s => s.id === stuId);
      if (!stu) return;
      const date = document.getElementById(scope + "WpDay")?.value;
      const subject = document.getElementById(scope + "WpSubject")?.value;
      const topicRaw = (document.getElementById(scope + "WpTopic")?.value || "").trim();
      const target = Math.max(0, Math.min(300, Math.round(Number(document.getElementById(scope + "WpTarget")?.value) || 0)));
      if (!date || !subject) return;
      const items = getPlanItems(stu).slice();
      items.push({ id: "wp_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6), date, subject, topic: topicRaw ? matchCatalogTopic(subject, topicRaw) : "", target, done: false, by: currentUser.role === "teacher" ? "teacher" : "student" });
      stu.weeklyPlan = { ...(stu.weeklyPlan || {}), items };
      const t = document.getElementById(scope + "WpTopic"); if (t) t.value = "";
      savePlanAndRerender(stu, scope);
    }

    function togglePlanItem(scope, stuId, itemId) {
      if (!planActorAllowed(stuId)) return;
      const stu = state.students.find(s => s.id === stuId);
      const it = getPlanItems(stu).find(x => x.id === itemId);
      if (!it) return;
      it.done = !it.done;
      savePlanAndRerender(stu, scope);
    }

    function deletePlanItem(scope, stuId, itemId) {
      if (!planActorAllowed(stuId)) return;
      const stu = state.students.find(s => s.id === stuId);
      if (!stu) return;
      stu.weeklyPlan = { ...(stu.weeklyPlan || {}), items: getPlanItems(stu).filter(x => x.id !== itemId) };
      savePlanAndRerender(stu, scope);
    }

    /** En zayıf 3 konuyu haftanın kalan günlerine dağıtır. */
    function fillPlanFromWeakTopics(scope, stuId) {
      if (!planActorAllowed(stuId)) return;
      const stu = state.students.find(s => s.id === stuId);
      if (!stu) return;
      const weak = computeTopicWeakness(stu).slice(0, 3);
      if (!weak.length) return showNotice("Henüz konu eksiği kaydı yok. Önce yanlış defterine konu ekleyin.");
      const monday = weekMonday(wpWeekOffset[scope] || 0);
      const today = todayStr(0);
      const days = [...Array(7)].map((_, i) => todayStrFrom(monday, i)).filter(d => d >= today);
      if (!days.length) return showNotice("Bu haftanın günleri geçti; sonraki haftaya geçip tekrar deneyin.");
      const items = getPlanItems(stu).slice();
      let added = 0;
      weak.forEach((w, i) => {
        // Her konu 2 kez: ilk gün ve birkaç gün sonra (aralıklı tekrar)
        [days[(i) % days.length], days[Math.min(days.length - 1, i + 3)]].forEach((d, k) => {
          if (items.some(x => x.date === d && x.subject === w.subject && x.topic === w.topic)) return;
          items.push({ id: "wp_" + Date.now() + "_" + i + k + Math.random().toString(36).slice(2, 5), date: d, subject: w.subject, topic: w.topic, target: k === 0 ? 30 : 20, done: false, by: currentUser.role === "teacher" ? "teacher" : "student" });
          added++;
        });
      });
      stu.weeklyPlan = { ...(stu.weeklyPlan || {}), items };
      savePlanAndRerender(stu, scope);
      showNotice(added ? `${added} plan maddesi konu eksiklerinden eklendi.` : "Bu konular zaten planda.");
    }

    function copyLastWeekPlan(scope, stuId) {
      if (!planActorAllowed(stuId)) return;
      const stu = state.students.find(s => s.id === stuId);
      if (!stu) return;
      const monday = weekMonday(wpWeekOffset[scope] || 0);
      const prevMonday = todayStrFrom(monday, -7);
      const prev = getPlanItems(stu).filter(it => it.date >= prevMonday && it.date < monday);
      if (!prev.length) return showNotice("Geçen hafta için plan bulunamadı.");
      const items = getPlanItems(stu).slice();
      let added = 0;
      prev.forEach((it, i) => {
        const d = todayStrFrom(it.date, 7);
        if (items.some(x => x.date === d && x.subject === it.subject && x.topic === it.topic)) return;
        items.push({ ...it, id: "wp_" + Date.now() + "_" + i + Math.random().toString(36).slice(2, 5), date: d, done: false });
        added++;
      });
      stu.weeklyPlan = { ...(stu.weeklyPlan || {}), items };
      savePlanAndRerender(stu, scope);
      showNotice(`${added} madde bu haftaya kopyalandı.`);
    }

    // ---------------------------------------------------------
    // VELİ GÖRÜŞME RAPORU (yazdır / PDF olarak kaydet)
    // ---------------------------------------------------------
    function buildParentMeetingReportHtml(stu) {
      const track = inferStudentTrack(stu);
      const goal = getStudentDailyTarget(stu);
      const today = todayStr(0);
      const start = todayStr(-27);
      const days = [...Array(28)].map((_, i) => todayStr(-27 + i));
      const mine = l => l.studentId === stu.id || l.username === stu.username;
      const logs = state.logs.filter(l => mine(l) && l.date >= start && l.date <= today);
      const dayTotal = d => sumCounts(logs.find(l => l.date === d)?.counts);
      const totals = days.map(dayTotal);
      const total = totals.reduce((a, b) => a + b, 0);
      const activeDays = totals.filter(x => x > 0).length;
      const goalDays = totals.filter(x => x >= goal).length;
      const pages = logs.reduce((a, l) => a + (Number(l.bookPages) || 0), 0);
      const weeks = [0, 1, 2, 3].map(w => ({
        label: `${days[w * 7].slice(8)}.${days[w * 7].slice(5, 7)}–${days[w * 7 + 6].slice(8)}.${days[w * 7 + 6].slice(5, 7)}`,
        sum: totals.slice(w * 7, w * 7 + 7).reduce((a, b) => a + b, 0),
        goalDays: totals.slice(w * 7, w * 7 + 7).filter(x => x >= goal).length
      }));
      const maxW = Math.max(1, ...weeks.map(w => w.sum));
      const bySubject = {};
      logs.forEach(l => Object.entries(l.counts || {}).forEach(([k, v]) => { bySubject[k] = (bySubject[k] || 0) + (Number(v) || 0); }));
      const subjRows = getDailySubjectsForTrack(track).map(s => [s, bySubject[s] || 0]);

      const exams = state.exams.filter(e => (e.studentId === stu.id || e.username === stu.username))
        .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 6);
      const examRows = exams.map((e, i) => {
        const prev = exams.slice(i + 1).find(x => (x.examType || "") === (e.examType || ""));
        const delta = prev ? Number(e.net) - Number(prev.net) : null;
        return `<tr><td>${escapeHtml(e.date || "")}</td><td>${escapeHtml(e.name || "")}</td><td>${escapeHtml(e.examType || track)}</td><td><b>${Number(e.net || 0).toFixed(2)}</b></td><td>${delta === null ? "—" : `<span class="${delta >= 0 ? "report-up" : "report-down"}">${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta).toFixed(2)}</span>`}</td><td>${escapeHtml(e.errorTag || "")}</td></tr>`;
      }).join("");

      const weak = computeTopicWeakness(stu).slice(0, 5);
      const mr = stu.mistakeReviews || [];
      const mrDone = mr.filter(m => m.d1 && m.d7 && m.d21).length;
      const plan = weekPlanStats(stu, weekMonday(0));
      const planPrev = weekPlanStats(stu, weekMonday(-1));
      const streak = computeStudentStreak(stu.id);

      // Otomatik öneriler
      const recs = [];
      if (activeDays < 20) recs.push(`Son 4 haftada ${28 - activeDays} gün hiç kayıt yok. Akşamları kısa bir "bugün kaydını girdin mi?" hatırlatması düzeni oturtabilir.`);
      if (goalDays / 28 < 0.5) recs.push(`Günlük hedef (${goal} soru) günlerin yalnızca %${Math.round(goalDays / 28 * 100)}'inde tutturuldu. Hedefi birlikte gerçekçi bir sayıya çekip istikrarı ödüllendirmek faydalı olur.`);
      if (weeks[3].sum < weeks[2].sum * 0.8) recs.push(`Son hafta soru sayısı bir önceki haftaya göre %${Math.round((1 - weeks[3].sum / Math.max(1, weeks[2].sum)) * 100)} düştü; yorgunluk ya da moral durumunu konuşmak iyi olur.`);
      if (weak[0]) recs.push(`Öncelikli konu: <b>${escapeHtml(weak[0].subject)} – ${escapeHtml(weak[0].topic)}</b> (${weak[0].wrong} soru kaçtı; en sık neden: ${escapeHtml(weak[0].mainReason)}). Bu hafta bu konuya ayrılan zamanı sorabilirsiniz.`);
      const zeroSubj = subjRows.filter(([, v]) => v === 0).map(([k]) => k);
      if (zeroSubj.length) recs.push(`Son 4 haftada hiç çalışılmamış ders(ler): ${escapeHtml(zeroSubj.join(", "))}.`);
      if (mr.length && mrDone / mr.length < 0.3) recs.push(`Yanlış defterindeki tekrarların çoğu tamamlanmamış (${mrDone}/${mr.length}). 1-7-21 gün tekrarları kalıcı öğrenmenin anahtarı.`);
      if (!recs.length) recs.push("Çalışma düzeni çok iyi gidiyor. Emeğini takdir etmeniz motivasyonunu daha da artıracaktır.");

      const kpi = (v, l) => `<div class="report-kpi"><b>${v}</b><span>${l}</span></div>`;
      return `
        <div class="report-head">
          <img src="img/emblem-128.webp" width="56" height="56" alt="" style="border-radius:14px;" />
          <div style="flex:1;">
            <h1>Veli Görüşme Raporu</h1>
            <div style="color:#475569;">${escapeHtml(stu.name)} • No: ${escapeHtml(stu.studentNo || "-")} • ${escapeHtml(stu.branch || "-")} • ${escapeHtml(track)}${track === "YKS" ? "/" + escapeHtml(inferStudentFieldType(stu)) : ""}</div>
            <div style="color:#64748b; font-size:12px;">Dönem: ${escapeHtml(formatTurkishLongDate(start))} – ${escapeHtml(formatTurkishLongDate(today))} (son 4 hafta)</div>
          </div>
          <div style="text-align:right; font-size:11px; color:#64748b;">Hazırlayan<br><b style="color:#0f172a;">${escapeHtml(currentUser?.name || "Yakup Gürpınar")}</b><br>${escapeHtml(nowTrTimestamp())}</div>
        </div>
        <div class="report-kpis">
          ${kpi(total, "toplam soru (4 hafta)")}
          ${kpi(Math.round(total / 28), "günlük ortalama soru")}
          ${kpi(`${goalDays}/28`, `hedef (${goal}) tutturulan gün`)}
          ${kpi(`${streak} gün`, "güncel kayıt serisi")}
        </div>
        <div class="report-two">
          <div>
            <h2>Haftalık Soru Sayısı</h2>
            <svg viewBox="0 0 360 120" width="100%" height="120" role="img" aria-label="Haftalık soru sayısı">
              ${weeks.map((w, i) => { const h = Math.round((w.sum / maxW) * 80); const x = 20 + i * 85; return `<rect x="${x}" y="${95 - h}" width="55" height="${h}" rx="5" fill="${i === 3 ? "#1d4ed8" : "#93c5fd"}"/><text x="${x + 27}" y="${90 - h}" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">${w.sum}</text><text x="${x + 27}" y="112" text-anchor="middle" font-size="9" fill="#64748b">${w.label}</text>`; }).join("")}
            </svg>
            <div style="font-size:11px; color:#64748b;">Haftalık hedef tutturulan gün: ${weeks.map(w => w.goalDays + "/7").join(" • ")}${pages ? ` • Kitap: ${pages} sayfa` : ""}</div>
          </div>
          <div>
            <h2>Derslere Göre Soru (4 hafta)</h2>
            <table><tbody>${subjRows.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td style="width:45%;"><div style="height:8px; border-radius:6px; background:#e2e8f0;"><div style="height:8px; border-radius:6px; background:#2563eb; width:${Math.round(v / Math.max(1, ...subjRows.map(r => r[1])) * 100)}%;"></div></div></td><td style="text-align:right;"><b>${v}</b></td></tr>`).join("")}</tbody></table>
          </div>
        </div>
        <h2>Deneme Sonuçları (son ${exams.length})</h2>
        ${exams.length ? `<table><thead><tr><th>Tarih</th><th>Deneme</th><th>Tür</th><th>Net</th><th>Değişim</th><th>Gözlem</th></tr></thead><tbody>${examRows}</tbody></table>` : `<div style="color:#64748b;">Bu dönemde deneme kaydı yok.</div>`}
        <div class="report-two">
          <div>
            <h2>Konu Bazlı Eksikler</h2>
            ${weak.length ? `<ol style="margin:0; padding-left:18px;">${weak.map(w => `<li><b>${escapeHtml(w.topic)}</b> (${escapeHtml(w.subject)}) — ${w.wrong} soru, ${escapeHtml(w.mainReason)}</li>`).join("")}</ol>` : `<div style="color:#64748b;">Yanlış defterine konu eklenmemiş.</div>`}
          </div>
          <div>
            <h2>Alışkanlıklar</h2>
            <div>Yanlış defteri: <b>${mr.length}</b> kayıt, tekrarları tamamlanan <b>${mrDone}</b></div>
            <div>Haftalık plana uyum: bu hafta <b>%${plan.pct}</b> (${plan.done}/${plan.due}), geçen hafta <b>%${planPrev.pct}</b> (${planPrev.done}/${planPrev.due})</div>
            ${stu.habitContract ? `<div>Haftalık söz: ${escapeHtml(stu.habitContract)} (${(stu.habitDays || []).filter(Boolean).length}/7)</div>` : ""}
            ${Number(stu.targetNet) > 0 ? `<div>Hedef: <b>${Number(stu.targetNet)} net</b> ${stu.targetGoalLabel ? "• " + escapeHtml(stu.targetGoalLabel) : ""}</div>` : ""}
            ${(() => { const r = reflectionSummary(stu); return r.n ? `<div>Deneme öz-analizi (son ${r.n}): dikkat hatası <b>${r.careless}</b>, konu eksiği <b>${r.gap}</b> soru${r.timeIssues ? `, ${r.timeIssues} denemede süre sorunu` : ""}</div>` : ""; })()}
          </div>
        </div>
        <h2>Ödev Karnesi</h2>
        ${hwReportCardHtml(stu, { print: true, noTitle: true })}
        <h2>Öğretmen Değerlendirmesi</h2>
        ${stu.specialNote ? `<div style="margin-bottom:6px;">${escapeHtml(stu.specialNote)}</div>` : ""}
        ${stu.actionTask ? `<div><b>Bu haftanın görevi:</b> ${escapeHtml(stu.actionTask)} ${stu.actionCompleted ? "✅" : ""}</div>` : ""}
        <h2>Görüşmede Konuşulacaklar (otomatik öneriler)</h2>
        <ul style="margin:0; padding-left:18px;">${recs.map(r => `<li>${r}</li>`).join("")}</ul>
        <h2>Görüşme Notları</h2>
        <div style="height:56px; border:1px dashed #cbd5e1; border-radius:8px;"></div>
        <div class="report-sign"><div>Öğretmen — ${escapeHtml(currentUser?.name || "")}</div><div>Veli</div></div>`;
    }

    function openParentMeetingReport(studentId) {
      if (!currentUser || currentUser.role !== "teacher") return;
      const stu = state.students.find(s => s.id === studentId);
      if (!stu) return;
      document.getElementById("reportOverlay")?.remove();
      const ov = document.createElement("div");
      ov.id = "reportOverlay";
      ov.className = "report-overlay";
      ov.setAttribute("role", "dialog");
      ov.setAttribute("aria-label", "Veli görüşme raporu");
      ov.innerHTML = `
        <div class="report-toolbar">
          <button type="button" class="primary" onclick="printParentMeetingReport()"><img class="si" src="img/si-yazdir.webp?v=4" alt="" /> Yazdır / PDF olarak kaydet</button>
          <button type="button" onclick="closeParentMeetingReport()">✕ Kapat</button>
        </div>
        <div class="report-page">${buildParentMeetingReportHtml(stu)}</div>`;
      document.body.appendChild(ov);
      ov.addEventListener("click", e => { if (e.target === ov) closeParentMeetingReport(); });
    }

    function printParentMeetingReport() {
      document.body.classList.add("printing-report");
      const done = () => { document.body.classList.remove("printing-report"); window.removeEventListener("afterprint", done); };
      window.addEventListener("afterprint", done);
      try { window.print(); } catch (_) { showNotice("Bu ekranda yazdırma desteklenmiyor; uygulamayı kendi adresinden açıp deneyin."); }
      setTimeout(done, 60000);
    }

    function closeParentMeetingReport() {
      document.getElementById("reportOverlay")?.remove();
      document.body.classList.remove("printing-report");
    }

    // ---------------------------------------------------------
    // DENEME SONRASI 2 DAKİKALIK ÖZ-ANALİZ
    // ---------------------------------------------------------
    const REFL_TIME = { ok: "Süre yetti", last: "Son bölüme yetişemedim", short: "Süre çok yetmedi" };

    function studentExamsSorted(stu) {
      return state.exams.filter(e => e.studentId === stu.id || e.username === stu.username)
        .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    }

    function reflectionSummary(stu, limit = 5) {
      const refl = stu.examReflections || {};
      const exams = studentExamsSorted(stu).filter(e => refl[e.id]).slice(0, limit);
      let careless = 0, gap = 0, timeIssues = 0;
      const hard = {};
      exams.forEach(e => {
        const r = refl[e.id];
        careless += Number(r.careless) || 0;
        gap += Number(r.gap) || 0;
        if (r.time && r.time !== "ok") timeIssues++;
        if (r.hardest) hard[r.hardest] = (hard[r.hardest] || 0) + 1;
      });
      const topHard = Object.entries(hard).sort((a, b) => b[1] - a[1])[0];
      return { n: exams.length, careless, gap, timeIssues, topHard: topHard ? topHard[0] : "", lastChange: exams[0] ? refl[exams[0].id].change : "" };
    }

    function reflectionInsightHtml(stu, forTeacher) {
      const s = reflectionSummary(stu);
      if (!s.n) return forTeacher ? `<span style="color:var(--muted);">Öğrenci henüz deneme sonrası öz-analiz doldurmadı.</span>` : "";
      const tot = Math.max(1, s.careless + s.gap);
      const pc = Math.round(s.careless / tot * 100), pg = 100 - pc;
      const msg = s.careless > s.gap
        ? "Kaybın çoğu <b>dikkat/işlem hatası</b>: konu tekrarından çok, işlem kontrolü ve soru okuma alışkanlığı önemli."
        : (s.gap > s.careless ? "Kaybın çoğu <b>bilgi/konu eksiği</b>: yanlış defteri ve konu tekrarına ağırlık verilmeli." : "Dikkat hatası ve konu eksiği dengeli.");
      return `<div><strong>Son ${s.n} denemenin öz-analizi:</strong> ${s.careless + s.gap} soru kaybı</div>
        <div class="refl-bar" title="Dikkat hatası %${pc} • Konu eksiği %${pg}"><span style="width:${pc}%; background:#f59e0b;"></span><span style="width:${pg}%; background:#ef4444;"></span></div>
        <div style="font-size:0.8rem;"><span style="color:#b45309;">■</span> Dikkat/işlem: ${s.careless} (%${pc}) &nbsp; <span style="color:#dc2626;">■</span> Konu eksiği: ${s.gap} (%${pg})${s.timeIssues ? ` &nbsp; ⏱️ ${s.timeIssues} denemede süre sorunu` : ""}${s.topHard ? ` &nbsp; 🧗 En çok zorlanılan: ${escapeHtml(s.topHard)}` : ""}</div>
        <div style="font-size:0.84rem; margin-top:4px;">${msg}</div>
        ${s.lastChange ? `<div style="font-size:0.8rem; margin-top:4px; color:var(--muted);">Son "bir dahaki sefere değiştireceğim": <em>${escapeHtml(s.lastChange)}</em></div>` : ""}`;
    }

    function renderStudentExamReflections() {
      const box = document.getElementById("stuExamReflectBox");
      if (!box) return;
      if (currentUser?.role !== "student") { box.classList.add("hidden"); return; }
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const exams = studentExamsSorted(stu).slice(0, 6);
      if (!exams.length) { box.classList.add("hidden"); return; }
      box.classList.remove("hidden");
      const refl = stu.examReflections || {};
      const subjects = [...new Set(exams.flatMap(e => Object.keys(e.subjects || {})))];
      const pending = exams.filter(e => !refl[e.id]);
      box.innerHTML = `<div class="info-box" style="margin:0;">
          <strong>🧠 Deneme Sonrası 2 Dakikalık Analiz</strong>
          <div style="font-size:0.82rem; color:var(--muted); margin-top:2px;">Her denemeden sonra 4 kısa soru: zamanla kaybının dikkatten mi, konu eksiğinden mi geldiği ortaya çıkar.</div>
          <div style="margin-top:8px;">${reflectionInsightHtml(stu, false)}</div>
        </div>
        ${pending.slice(0, 2).map(e => `
          <div class="refl-card pending">
            <div><strong>${escapeHtml(e.name || "Deneme")}</strong> <small style="color:var(--muted);">• ${escapeHtml(e.date || "")} • ${Number(e.net || 0).toFixed(2)} net • ${e.wrong ?? "?"} yanlış</small></div>
            <div class="refl-grid">
              <div><label for="rf_time_${escapeHtml(e.id)}">Süre</label><select id="rf_time_${escapeHtml(e.id)}">${Object.entries(REFL_TIME).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>
              <div><label for="rf_care_${escapeHtml(e.id)}">Dikkat/işlem hatası (soru)</label><input id="rf_care_${escapeHtml(e.id)}" type="number" min="0" max="120" value="0" inputmode="numeric" /></div>
              <div><label for="rf_gap_${escapeHtml(e.id)}">Bilmediğim konu (soru)</label><input id="rf_gap_${escapeHtml(e.id)}" type="number" min="0" max="120" value="0" inputmode="numeric" /></div>
              <div><label for="rf_hard_${escapeHtml(e.id)}">En zorlandığım bölüm</label><select id="rf_hard_${escapeHtml(e.id)}"><option value="">—</option>${subjects.map(s => `<option>${escapeHtml(s)}</option>`).join("")}</select></div>
            </div>
            <label for="rf_change_${escapeHtml(e.id)}" style="margin-top:8px;">Bir sonraki denemede değiştireceğim tek şey</label>
            <input id="rf_change_${escapeHtml(e.id)}" placeholder="Örn: Paragrafı en sona bırakacağım / işlemleri kenarda kontrol edeceğim" />
            <div class="row-actions" style="margin-top:8px;"><button type="button" class="success" onclick="saveExamReflection('${escapeHtml(e.id)}')">Analizi Kaydet</button></div>
          </div>`).join("")}
        ${pending.length > 2 ? `<div style="font-size:0.8rem; color:var(--muted); margin-top:6px;">${pending.length - 2} deneme daha analiz bekliyor; yukarıdakileri kaydedince sıradakiler görünür.</div>` : ""}`;
    }

    function saveExamReflection(examId) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const v = id => document.getElementById(id + examId)?.value;
      const careless = Math.max(0, Math.min(120, Math.round(Number(v("rf_care_")) || 0)));
      const gap = Math.max(0, Math.min(120, Math.round(Number(v("rf_gap_")) || 0)));
      stu.examReflections = { ...(stu.examReflections || {}) };
      stu.examReflections[examId] = { time: v("rf_time_") || "ok", careless, gap, hardest: v("rf_hard_") || "", change: (v("rf_change_") || "").trim().slice(0, 200), at: todayStr(0) };
      // En fazla son 30 deneme
      const keep = new Set(studentExamsSorted(stu).slice(0, 30).map(e => e.id));
      Object.keys(stu.examReflections).forEach(k => { if (!keep.has(k)) delete stu.examReflections[k]; });
      saveState();
      upsertCoachingToCloud(stu, ["reflections"]);
      renderStudentExamReflections();
      showNotice(gap > 0
        ? `Analiz kaydedildi. Bilmediğin ${gap} soruyu "Hedef" sekmesindeki yanlış defterine konu olarak eklemeyi unutma.`
        : "Analiz kaydedildi. Harika, her deneme bir öncekinden daha bilinçli olacak.");
    }

    // ---------------------------------------------------------
    // HEDEF NET / PUAN PLANI: kalan süre, gereken haftalık artış, gidişat tahmini, ders dağılımı
    // ---------------------------------------------------------
    function computeTargetPlan(stu, stat, targetNet) {
      const track = inferStudentTrack(stu);
      const examDate = state.examDates?.[track] || "";
      const daysLeft = examDate ? diffDaysFromTodayTr(examDate) : null;
      const weeksLeft = daysLeft !== null ? Math.max(0, daysLeft / 7) : null;
      const exams = studentExamsSorted(stu);
      const type = exams[0]?.examType || (isYksFam(track) ? "TYT" : "LGS");
      const same = exams.filter(e => (e.examType || type) === type).slice(0, 6).reverse(); // eskiden yeniye
      const base = same.length >= 3
        ? same.slice(-3).reduce((a, e) => a + Number(e.net || 0), 0) / 3
        : Number(stat.lastNet || 0);
      // Deneme başına eğilim (en küçük kareler); deneme tarihleri arası ~1 hafta varsayımıyla haftalık eğilim
      let trendPerExam = 0;
      if (same.length >= 3) {
        const n = same.length, xs = same.map((_, i) => i), ys = same.map(e => Number(e.net || 0));
        const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
        const num = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0);
        const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0) || 1;
        trendPerExam = num / den;
      }
      const needed = Math.max(0, targetNet - base);
      const perWeek = weeksLeft ? needed / Math.max(1, weeksLeft) : null;
      const projected = weeksLeft !== null ? base + trendPerExam * weeksLeft : null;
      // Gereken artışı, en çok "boşluğu" olan derslere orantılı dağıt
      const loss = Object.entries(stat.subLoss || {}).filter(([, v]) => v > 0);
      const lossSum = loss.reduce((a, [, v]) => a + v, 0) || 1;
      const alloc = loss.map(([k, v]) => ({ subject: k, plus: Math.min(v, needed * v / lossSum), room: v }))
        .sort((a, b) => b.plus - a.plus).slice(0, 4);
      const scoreNow = calcEstimatedScoreFromNet(base, track, type);
      const scoreTarget = calcEstimatedScoreFromNet(targetNet, track, type);
      return { track, type, examDate, daysLeft, weeksLeft, base, trendPerExam, needed, perWeek, projected, alloc, scoreNow, scoreTarget, examCount: same.length };
    }

    function targetPlanHtml(stu, stat, targetNet) {
      const p = computeTargetPlan(stu, stat, targetNet);
      if (!p.needed && p.base >= targetNet) return "";
      const fmt = x => Number(x).toFixed(2);
      let pace = "";
      if (p.daysLeft !== null && p.daysLeft > 0) {
        if (p.examCount >= 3) {
          const weeksToTarget = p.trendPerExam > 0.05 ? p.needed / p.trendPerExam : null;
          pace = weeksToTarget !== null && weeksToTarget <= p.weeksLeft
            ? `<div style="color:var(--success); font-weight:700;">📈 Bu tempo sürerse hedefe yaklaşık ${Math.max(1, Math.ceil(weeksToTarget))} haftada (haftada bir deneme varsayımıyla) ulaşırsın — sınavdan önce yetişiyorsun!</div>`
            : (weeksToTarget !== null
              ? `<div style="color:#b45309; font-weight:700;">📉 Bu tempoyla hedefe ~${Math.ceil(weeksToTarget)} haftada ulaşılıyor ama sınava ${p.weeksLeft.toFixed(0)} hafta var. Haftalık artışı biraz hızlandırmak gerekiyor.</div>`
              : `<div style="color:#b45309; font-weight:700;">📉 Son denemelerde net artmıyor. Hedef için haftada +${fmt(p.perWeek)} net artış gerekiyor; konu eksiklerine odaklanmak iyi olur.</div>`);
        } else {
          pace = `<div style="color:var(--muted);">Gidişat tahmini için aynı türde en az 3 deneme gerekiyor.</div>`;
        }
      }
      return `
        <div style="margin-top:8px; padding-top:8px; border-top:1px dashed var(--border);">
          <div><strong>🎯 Hedef Planı (${escapeHtml(p.type)})</strong> <small style="color:var(--muted);">• dayanak: son ${Math.min(3, p.examCount) || 1} denemenin ortalaması ${fmt(p.base)} net → hedefe <strong>${fmt(p.needed)} net</strong> var</small></div>
          ${p.daysLeft !== null && p.daysLeft > 0
            ? `<div>Sınava <strong>${p.daysLeft} gün</strong> (~${p.weeksLeft.toFixed(1)} hafta) var → her hafta ortalama <strong>+${fmt(p.perWeek)} net</strong> artış gerekiyor.</div>`
            : `<div style="color:var(--muted);">Sınav tarihi girilmediği için haftalık plan hesaplanamadı.</div>`}
          ${p.examCount >= 3 ? `<div>Şu anki eğilimin: deneme başına <strong>${p.trendPerExam >= 0 ? "+" : ""}${fmt(p.trendPerExam)} net</strong>.</div>` : ""}
          ${pace}
          ${p.alloc.length ? `<div style="margin-top:4px;">Bu farkı kapatmanın en kolay yolu (en çok boşluk olan dersler):</div>
            <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:4px;">${p.alloc.map(a => `<span class="pill pill-blue" title="Bu derste en fazla ${fmt(a.room)} net daha alınabilir">${escapeHtml(a.subject)} +${fmt(a.plus)}</span>`).join("")}</div>` : ""}
          <div style="font-size:0.78rem; color:var(--muted); margin-top:6px;">Tahmini puan (yaklaşık, resmî hesap değildir): şu an ~${p.scoreNow} → hedef ~${p.scoreTarget}</div>
        </div>`;
    }

    // =========================================================
    // ORTAK: FOTOĞRAF YÜKLEME & GÖRÜNTÜLEME (Takıldım / cevaplar)
    // =========================================================
    async function uploadAppPhoto(ownerUsername, prefix, file) {
      if (useCloudPhotos() && navigator.onLine !== false) {
        const { blob } = await compressImageFile(file, 1280, 0.72);
        const path = `${ownerUsername}/${prefix}_${Date.now()}.jpg`;
        const { error } = await supaClient.storage.from(MISTAKE_PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
        if (error) throw new Error(error.message || "Fotoğraf yüklenemedi.");
        return { path, data: null };
      }
      if (useCloudPhotos()) throw new Error("İnternet yokken fotoğraflı soru gönderilemiyor. Bağlantı gelince tekrar deneyin.");
      const { dataUrl } = await compressImageFile(file, 720, 0.6);
      return { path: null, data: dataUrl };
    }

    const BLANK_GIF = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
    function appThumbHtml(path, data, caption, cls = "help-thumb") {
      if (!path && !data) return "";
      const cap = escapeHtml(caption || "");
      return data
        ? `<img class="${cls}" alt="Fotoğraf" src="${escapeHtml(data)}" data-cap="${cap}" onclick="openImageLightbox(this.src, this.dataset.cap)" />`
        : `<img class="${cls}" alt="Fotoğraf" src="${BLANK_GIF}" data-ph-path="${escapeHtml(path)}" data-cap="${cap}" onclick="openImageLightbox(this.src, this.dataset.cap)" />`;
    }

    async function hydratePathThumbs(root) {
      for (const img of (root || document).querySelectorAll("img[data-ph-path]")) {
        const url = await getMistakePhotoUrl({ photoPath: img.dataset.phPath });
        if (url) { img.src = url; img.removeAttribute("data-ph-path"); }
      }
    }

    function openImageLightbox(src, caption) {
      if (!src || src === BLANK_GIF) return;
      document.getElementById("photoLightbox")?.remove();
      const box = document.createElement("div");
      box.id = "photoLightbox";
      box.className = "photo-lightbox";
      box.setAttribute("role", "dialog");
      box.innerHTML = `<img src="${escapeHtml(src)}" alt="Fotoğraf" /><div class="cap">${escapeHtml(caption || "")}</div>
        <button type="button" onclick="document.getElementById('photoLightbox')?.remove()">✕ Kapat</button>`;
      box.addEventListener("click", e => { if (e.target === box) box.remove(); });
      document.body.appendChild(box);
    }

    function fmtDateTimeTr(iso) {
      if (!iso) return "";
      const d = new Date(iso);
      if (isNaN(d)) return String(iso);
      return d.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    }

    function usingCloudData() { return Boolean(supaClient && authState.active); }

    async function loadExtrasFromCloud() {
      if (!usingCloudData()) return;
      try {
        const [h, a, s] = await Promise.all([
          supaClient.from("help_requests").select("*").order("created_at", { ascending: false }).limit(300),
          supaClient.from("assignments").select("id, title, track, branch, subject, topic, question_count, due_date, active, created_by, created_at").order("created_at", { ascending: false }).limit(200),
          supaClient.from("assignment_submissions").select("*").order("submitted_at", { ascending: false }).limit(3000)
        ]);
        if (!h.error) state.helpRequests = h.data || [];
        if (!a.error) state.assignments = (a.data || []).map(x => ({ ...x, answer_key: (state.assignments || []).find(o => o.id === x.id)?.answer_key || "" }));
        if (!s.error) state.submissions = s.data || [];
        saveState();
      } catch (err) { cloudLoadFail("ek veriler", err); }
    }

    // =========================================================
    // TAKILDIM KUTUSU
    // =========================================================
    function myHelpRequests(stu) {
      return (state.helpRequests || []).filter(h => h.student_username === stu.username)
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    }

    function renderStudentHelp() {
      const box = document.getElementById("stuHelpBox");
      if (!box || currentUser?.role !== "student") return;
      const keepNote = document.getElementById("helpNote")?.value || "";
      setTimeout(() => { const n = document.getElementById("helpNote"); if (n && !n.value && keepNote) n.value = keepNote; }, 0);
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const subjects = getDailySubjectsForTrack(inferStudentTrack(stu));
      const list = myHelpRequests(stu).filter(h => h.status !== "closed").slice(0, 10);
      const answered = list.filter(h => h.status === "answered").length;
      const badge = document.getElementById("stuHelpBadge");
      if (badge) { badge.textContent = answered ? `${answered} cevap` : ""; badge.classList.toggle("hidden", !answered); }
      box.innerHTML = `
        <small style="color:var(--muted); display:block; margin-bottom:8px;">Çözemediğin sorunun fotoğrafını çek ya da kısaca yaz; öğretmenin cevabı buraya (ve bağlıysan Telegram'a) gelir.</small>
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); align-items:end;">
          <div><label for="helpSubject">Ders</label><select id="helpSubject" onchange="refreshHelpTopicList()">${subjects.map(s => `<option>${escapeHtml(s)}</option>`).join("")}</select></div>
          <div><label for="helpTopic">Konu</label><input id="helpTopic" list="helpTopicList" autocomplete="off" placeholder="Örn: Üslü İfadeler" /><datalist id="helpTopicList"></datalist></div>
          <div><label for="helpPhoto">📷 Soru fotoğrafı</label><input id="helpPhoto" type="file" accept="image/*" capture="environment" /></div>
        </div>
        <label for="helpNote" style="margin-top:8px;">Nerede takıldın?</label>
        <textarea id="helpNote" rows="2" maxlength="600" placeholder="Örn: 2. adımda üsleri nasıl topladığımı anlamadım"></textarea>
        <div class="row-actions"><button type="button" class="primary" id="helpSendBtn" onclick="submitHelpRequest()">🆘 Öğretmene Gönder</button></div>
        ${list.length ? list.map(h => `
          <div class="help-card ${h.status}">
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <strong>${escapeHtml(h.subject)}${h.topic ? " – " + escapeHtml(h.topic) : ""}</strong>
              <span class="pill ${h.status === "answered" ? "pill-green" : "pill-amber"}">${h.status === "answered" ? "Cevaplandı" : "Bekliyor"}</span>
            </div>
            <div style="display:flex; gap:10px; margin-top:6px; align-items:flex-start;">
              ${appThumbHtml(h.photo_path, h.photo_data, "Sorum")}
              <div style="font-size:0.86rem;">${escapeHtml(h.note || "")}<div style="font-size:0.74rem; color:var(--muted);">${escapeHtml(fmtDateTimeTr(h.created_at))}</div></div>
            </div>
            ${h.status === "answered" ? `
              <div style="margin-top:8px; padding:8px; border-radius:8px; background:var(--pill-green-bg);">
                <div style="font-size:0.78rem; font-weight:700;">🧑‍🏫 ${escapeHtml(h.answered_by || "Öğretmen")} • ${escapeHtml(fmtDateTimeTr(h.answered_at))}</div>
                <div style="display:flex; gap:10px; margin-top:4px; align-items:flex-start;">
                  ${appThumbHtml(h.answer_photo_path, h.answer_photo_data, "Öğretmenin cevabı")}
                  <div style="font-size:0.88rem;">${escapeHtml(h.answer_text || "")}</div>
                </div>
              </div>
              <div class="row-actions" style="margin-top:6px;"><button type="button" class="chip-btn" onclick="closeHelpRequest('${escapeHtml(h.id)}')"><img class="si" src="img/si-onay.webp?v=4" alt="" /> Anladım, kapat</button></div>` : ""}
          </div>`).join("") : ""}`;
      refreshHelpTopicList();
      hydratePathThumbs(box);
    }

    function refreshHelpTopicList() {
      const sub = document.getElementById("helpSubject")?.value;
      const dl = document.getElementById("helpTopicList");
      if (dl) dl.innerHTML = getTopicsForSubject(sub).map(t => `<option value="${escapeHtml(t)}"></option>`).join("");
    }

    async function submitHelpRequest() {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const subject = document.getElementById("helpSubject")?.value || "";
      const topicRaw = (document.getElementById("helpTopic")?.value || "").trim();
      const note = (document.getElementById("helpNote")?.value || "").trim();
      const file = document.getElementById("helpPhoto")?.files?.[0];
      if (!note && !file) return alert("Lütfen sorunun fotoğrafını ekleyin ya da nerede takıldığınızı yazın.");
      const btn = document.getElementById("helpSendBtn");
      if (btn) btn.disabled = true;
      try {
        let photo = { path: null, data: null };
        if (file) photo = await uploadAppPhoto(stu.username || stu.studentNo, "help", file);
        const row = { student_username: stu.username, subject, topic: topicRaw ? matchCatalogTopic(subject, topicRaw) : "", note: note.slice(0, 600), photo_path: photo.path, status: "open" };
        if (usingCloudData()) {
          if (navigator.onLine === false) throw new Error("İnternet bağlantısı yok; soruyu bağlantı gelince gönderebilirsin.");
          const { data, error } = await supaClient.from("help_requests").insert(row).select().single();
          if (error) throw new Error(error.message);
          state.helpRequests = [data, ...(state.helpRequests || [])];
        } else {
          state.helpRequests = [{ ...row, id: "h_" + Date.now(), photo_data: photo.data, created_at: new Date().toISOString() }, ...(state.helpRequests || [])];
        }
        saveState();
        ["helpNote", "helpTopic", "helpPhoto"].forEach(i => { const el = document.getElementById(i); if (el) el.value = ""; });
        renderStudentHelp();
        showNotice("Sorun öğretmenine gönderildi. Cevap gelince burada göreceksin.");
      } catch (err) {
        alert(err.message || "Gönderilemedi.");
      } finally {
        if (btn) btn.disabled = false;
      }
    }

    async function closeHelpRequest(id) {
      const h = (state.helpRequests || []).find(x => x.id === id);
      if (!h) return;
      if (currentUser?.role !== "teacher" && h.student_username !== currentUser?.username) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("help_requests").update({ status: "closed" }).eq("id", id);
        if (error) return alert(error.message);
      }
      h.status = "closed";
      saveState();
      currentUser?.role === "teacher" ? renderTeacherHelp() : renderStudentHelp();
    }

    function renderTeacherHelp() {
      const box = document.getElementById("teacherHelpBox");
      if (!box || currentUser?.role !== "teacher") return;
      const drafts = {};
      box.querySelectorAll("textarea[id^=ans_]").forEach(t => { if (t.value) drafts[t.id] = t.value; });
      setTimeout(() => Object.entries(drafts).forEach(([k, v]) => { const t = document.getElementById(k); if (t && !t.value) t.value = v; }), 0);
      const mine = new Map(state.students.map(s => [s.username, s]));
      const list = (state.helpRequests || []).filter(h => mine.has(h.student_username) && h.status !== "closed")
        .sort((a, b) => (a.status === "open" ? 0 : 1) - (b.status === "open" ? 0 : 1) || String(b.created_at).localeCompare(String(a.created_at)))
        .slice(0, 30);
      const open = list.filter(h => h.status === "open").length;
      const badge = document.getElementById("tchHelpBadge");
      if (badge) { badge.textContent = open ? `${open} yeni` : ""; badge.classList.toggle("hidden", !open); }
      if (open) document.getElementById("teacherHelpPanel")?.setAttribute("open", "");
      const kbBar = `<button type="button" class="kb-open-bar" onclick="kbOpen('help')">${si("mesaj", "si-lg")}<span><b>Soru panosunu aç</b><small>Fotoğrafın üzerine işaretleyerek cevapla • ${open} yeni soru</small></span><em>→</em></button>`;
      if (!list.length) {
        box.innerHTML = kbBar + emptyStateHtml("🆘", "Bekleyen soru yok", "Öğrenciler 'Takıldım' bölümünden soru gönderdiğinde burada ve Telegram'da görünür.");
        return;
      }
      box.innerHTML = kbBar + list.map(h => {
        const s = mine.get(h.student_username);
        return `
          <div class="help-card ${h.status}">
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <span><strong>${escapeHtml(s?.name || h.student_username)}</strong> <small style="color:var(--muted);">${escapeHtml(s?.branch || "")} • ${escapeHtml(fmtDateTimeTr(h.created_at))}</small></span>
              <span class="pill ${h.status === "open" ? "pill-red" : "pill-green"}">${h.status === "open" ? "Cevap bekliyor" : "Cevaplandı"}</span>
            </div>
            <div style="font-weight:700; margin-top:4px;">${escapeHtml(h.subject)}${h.topic ? " – " + escapeHtml(h.topic) : ""}</div>
            <div style="display:flex; gap:10px; margin-top:6px; align-items:flex-start;">
              ${appThumbHtml(h.photo_path, h.photo_data, `${s?.name || ""} • ${h.subject}`)}
              <div style="font-size:0.88rem;">${escapeHtml(h.note || "")}</div>
            </div>
            ${h.status === "open" ? `
              <label for="ans_${escapeHtml(h.id)}" style="margin-top:8px;">Cevabınız</label>
              <textarea id="ans_${escapeHtml(h.id)}" rows="2" maxlength="1500" placeholder="Kısa açıklama ya da ipucu..."></textarea>
              <div class="grid" style="grid-template-columns: 1fr auto auto; align-items:end; gap:8px;">
                <div><label for="ansp_${escapeHtml(h.id)}">📷 Çözüm fotoğrafı (isteğe bağlı)</label><input id="ansp_${escapeHtml(h.id)}" type="file" accept="image/*" capture="environment" /></div>
                <button type="button" class="success" onclick="answerHelpRequest('${escapeHtml(h.id)}')">Cevapla</button>
                <button type="button" class="chip-btn" onclick="closeHelpRequest('${escapeHtml(h.id)}')">Kapat</button>
              </div>` : `
              <div style="margin-top:6px; font-size:0.84rem; color:var(--muted);">Cevap: ${escapeHtml(h.answer_text || "(fotoğraflı)")}</div>`}
          </div>`;
      }).join("");
      hydratePathThumbs(box);
    }

    async function answerHelpRequest(id) {
      if (!currentUser || currentUser.role !== "teacher") return;
      const h = (state.helpRequests || []).find(x => x.id === id);
      if (!h) return;
      const text = (document.getElementById("ans_" + id)?.value || "").trim();
      const file = document.getElementById("ansp_" + id)?.files?.[0];
      if (!text && !file) return alert("Lütfen bir açıklama yazın ya da çözüm fotoğrafı ekleyin.");
      try {
        let photo = { path: null, data: null };
        if (file) photo = await uploadAppPhoto(h.student_username, "cevap", file);
        const patch = { status: "answered", answer_text: text, answer_photo_path: photo.path, answered_by: currentUser.name || currentUser.username, answered_at: new Date().toISOString() };
        if (usingCloudData()) {
          const { error } = await supaClient.from("help_requests").update(patch).eq("id", id);
          if (error) throw new Error(error.message);
        }
        Object.assign(h, patch, photo.data ? { answer_photo_data: photo.data } : {});
        saveState();
        renderTeacherHelp();
        showNotice("Cevap gönderildi; öğrenci Telegram'a bağlıysa bildirim de aldı.");
      } catch (err) {
        alert(err.message || "Cevap gönderilemedi.");
      }
    }

    // =========================================================
    // ÖDEV & TEST DAĞITIMI
    // =========================================================
    const asgOptions = track => isYksFam(track) ? ["A", "B", "C", "D", "E"] : ["A", "B", "C", "D"];
    let asgDraftAnswers = {};

    function eligibleStudentsFor(a) {
      return state.students.filter(s => inferStudentTrack(s) === a.track && (!a.branch || s.branch === a.branch));
    }
    function submissionOf(a, username) {
      return (state.submissions || []).find(x => x.assignment_id === a.id && x.student_username === username);
    }
    function cleanKey(k) { return String(k || "").toUpperCase().replace(/[^A-EX]/g, ""); }

    function renderStudentAssignments() {
      const box = document.getElementById("stuAssignmentsBox");
      if (!box || currentUser?.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const track = inferStudentTrack(stu);
      const today = todayStr(0);
      const list = (state.assignments || []).filter(a => a.active !== false && a.track === track && (!a.branch || a.branch === stu.branch))
        .sort((a, b) => String(a.due_date || "9999").localeCompare(String(b.due_date || "9999")));
      const pending = list.filter(a => !submissionOf(a, stu.username));
      const badge = document.getElementById("stuAsgBadge");
      if (badge) { badge.textContent = pending.length ? `${pending.length} bekliyor` : ""; badge.classList.toggle("hidden", !pending.length); }
      if (!list.length) {
        box.innerHTML = emptyStateHtml("📚", "Atanmış ödev yok", "Öğretmenin test atadığında burada görünür; cevaplarını işaretleyip anında puanını görürsün.");
        return;
      }
      const opts = asgOptions(track);
      box.innerHTML = list.map(a => {
        const sub = submissionOf(a, stu.username);
        const late = a.due_date && a.due_date < today;
        const soon = a.due_date && !late && diffDaysFromTodayTr(a.due_date) <= 1;
        const head = `<div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <span><strong>${escapeHtml(a.title)}</strong> <small style="color:var(--muted);">• ${escapeHtml(a.subject)}${a.topic ? " – " + escapeHtml(a.topic) : ""} • ${a.question_count} soru</small></span>
            ${sub ? `<span class="pill pill-green">${Number(sub.net).toFixed(2)} net</span>` : `<span class="pill ${late ? "pill-red" : (soon ? "pill-amber" : "pill-blue")}">${a.due_date ? (late ? "Süresi geçti: " : "Son gün: ") + escapeHtml(a.due_date.slice(8) + "." + a.due_date.slice(5, 7)) : "Süre yok"}</span>`}
          </div>`;
        if (sub) {
          const key = cleanKey(sub.key_revealed || a.answer_key || "");
          return `<div class="asg-card done">${head}
            <div style="font-size:0.84rem; margin-top:4px;">✅ ${sub.correct} doğru • ❌ ${sub.wrong} yanlış • ⬜ ${sub.blank} boş</div>
            ${key ? `<details style="margin-top:6px;"><summary style="font-size:0.8rem; cursor:pointer;">Cevaplarımı anahtarla karşılaştır</summary><div class="bubble-grid">${[...Array(a.question_count)].map((_, i) => {
              const my = (sub.answers || "")[i] || "-"; const k = key[i] || "";
              return `<div class="bubble-row"><span class="qn">${i + 1}</span>${opts.map(o => `<span class="bubble ${my === o ? (o === k || k === "X" ? "ok" : "bad") : (o === k ? "key" : "")}" style="display:inline-flex; align-items:center; justify-content:center;">${o}</span>`).join("")}</div>`;
            }).join("")}</div></details>` : ""}
          </div>`;
        }
        const draft = asgDraftAnswers[a.id] || "";
        return `<div class="asg-card ${soon || late ? "due-soon" : ""}">${head}
          <div class="bubble-grid" role="group" aria-label="${escapeHtml(a.title)} cevap kâğıdı">${[...Array(a.question_count)].map((_, i) =>
            `<div class="bubble-row"><span class="qn">${i + 1}</span>${opts.map(o => `<button type="button" class="bubble ${draft[i] === o ? "on" : ""}" onclick="pickAsgAnswer('${escapeHtml(a.id)}', ${i}, '${o}')" aria-label="Soru ${i + 1} ${o}">${o}</button>`).join("")}</div>`).join("")}</div>
          <div class="row-actions" style="margin-top:8px;">
            <button type="button" class="success" onclick="submitAssignmentAnswers('${escapeHtml(a.id)}')">Gönder ve Puanla</button>
            <small style="color:var(--muted); align-self:center;">Boş bıraktığın sorular boş sayılır. Gönderdikten sonra değiştirilemez.</small>
          </div>
        </div>`;
      }).join("");
    }

    function pickAsgAnswer(id, i, opt) {
      const a = (state.assignments || []).find(x => x.id === id);
      if (!a) return;
      const arr = (asgDraftAnswers[id] || "").padEnd(a.question_count, "-").split("");
      arr[i] = arr[i] === opt ? "-" : opt;
      asgDraftAnswers[id] = arr.join("");
      renderStudentAssignments();
    }

    function gradeLocally(a, answers) {
      const key = cleanKey(a.answer_key);
      let c = 0, w = 0, b = 0;
      for (let i = 0; i < a.question_count; i++) {
        const my = answers[i] || "-", k = key[i] || "";
        if (!/[A-E]/.test(my)) b++;
        else if (!k || k === "X" || my === k) c++;
        else w++;
      }
      const net = Number((c - w / (isYksFam(a.track) ? 4 : 3)).toFixed(2));
      return { correct: c, wrong: w, blank: b, net, key };
    }

    async function submitAssignmentAnswers(id) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      const a = (state.assignments || []).find(x => x.id === id);
      if (!stu || !a) return;
      const answers = (asgDraftAnswers[id] || "").padEnd(a.question_count, "-").slice(0, a.question_count);
      const blanks = answers.split("").filter(x => x === "-").length;
      if (blanks === a.question_count) return alert("Hiç cevap işaretlemedin.");
      if (blanks && !await uiConfirm(`${blanks} soru boş. Yine de gönderilsin mi?`)) return;
      try {
        let res;
        if (usingCloudData()) {
          if (navigator.onLine === false) throw new Error("İnternet yokken gönderilemiyor; bağlantı gelince tekrar dene.");
          const { data, error } = await supaClient.rpc("submit_assignment", { p_id: id, p_answers: answers });
          if (error) throw new Error(error.message);
          res = data;
        } else {
          res = gradeLocally(a, answers);
        }
        state.submissions = [{ id: "sub_" + Date.now(), assignment_id: id, student_username: stu.username, answers, correct: res.correct, wrong: res.wrong, blank: res.blank, net: res.net, key_revealed: res.key, submitted_at: new Date().toISOString() }, ...(state.submissions || [])];
        delete asgDraftAnswers[id];
        // Yanlış + boşları yanlış defterine ekle
        const lost = (Number(res.wrong) || 0) + (Number(res.blank) || 0);
        if (lost > 0 && a.subject) {
          stu.mistakeReviews = stu.mistakeReviews || [];
          stu.mistakeReviews.unshift({ id: "mr_" + Date.now(), subject: a.subject, reason: "Konu Eksikliği", topic: a.topic || a.title, wrongCount: Math.min(50, lost), source: a.title, addedAt: todayStr(0), d1: false, d7: false, d21: false });
          upsertCoachingToCloud(stu, ["studentGrowth"]);
        }
        saveState();
        renderStudentAssignments();
        showNotice(`Puanın: ${Number(res.net).toFixed(2)} net (${res.correct} D • ${res.wrong} Y • ${res.blank} B)${lost && a.subject ? ". Kaçan sorular yanlış defterine eklendi." : ""}`);
      } catch (err) {
        alert(err.message || "Gönderilemedi.");
      }
    }

    function refreshAsgTopicList() {
      const dl = document.getElementById("asgTopicList");
      if (dl) dl.innerHTML = getTopicsForSubject(document.getElementById("asgSubject")?.value).map(t => `<option value="${escapeHtml(t)}"></option>`).join("");
    }

    let asgFormTrack = null;
    function renderTeacherAssignments(forceForm = false) {
      const box = document.getElementById("teacherAssignBox");
      if (!box || currentUser?.role !== "teacher") return;
      if (!document.getElementById("asgFormWrap")) box.innerHTML = `<div id="asgFormWrap"></div><div id="asgListWrap"></div>`;
      const tracks = TRACKS;
      const selTrack = document.getElementById("asgTrack")?.value || "LGS";
      const branches = Array.from(new Set(state.students.filter(s => inferStudentTrack(s) === selTrack).map(s => s.branch).filter(Boolean))).sort();
      const subjects = getDailySubjectsForTrack(selTrack);
      const list = (state.assignments || []).slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 30);
      if (forceForm || asgFormTrack !== selTrack || !document.getElementById("asgTitle")) {
        const keep = { title: document.getElementById("asgTitle")?.value || "" };
        asgFormTrack = selTrack;
        document.getElementById("asgFormWrap").innerHTML = `
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); align-items:end;">
          <div><label for="asgTitle">Başlık</label><input id="asgTitle" placeholder="Örn: Üslü İfadeler Tarama-1" /></div>
          <div><label for="asgTrack">Kademe</label><select id="asgTrack" onchange="renderTeacherAssignments(true)">${tracks.map(t => `<option ${t === selTrack ? "selected" : ""}>${t}</option>`).join("")}</select></div>
          <div><label for="asgBranch">Şube</label><select id="asgBranch"><option value="">Tüm ${selTrack} öğrencileri</option>${branches.map(b => `<option>${escapeHtml(b)}</option>`).join("")}</select></div>
          <div><label for="asgSubject">Ders</label><select id="asgSubject" onchange="refreshAsgTopicList()">${subjects.map(s => `<option>${escapeHtml(s)}</option>`).join("")}</select></div>
          <div><label for="asgTopic">Konu</label><input id="asgTopic" list="asgTopicList" autocomplete="off" /><datalist id="asgTopicList">${getTopicsForSubject(subjects[0]).map(t => `<option value="${escapeHtml(t)}"></option>`).join("")}</datalist></div>
          <div><label for="asgCount">Soru sayısı</label><input id="asgCount" type="number" min="1" max="200" value="20" inputmode="numeric" /></div>
          <div><label for="asgDue">Son gün</label><input id="asgDue" type="date" value="${todayStr(3)}" /></div>
        </div>
        <label for="asgKey" style="margin-top:8px;">Cevap anahtarı <small style="color:var(--muted);">(${isYksFam(selTrack) ? "A–E" : "A–D"}; boşluklar önemsiz; iptal edilen soru için X)</small></label>
        <input id="asgKey" placeholder="Örn: ABCDA BBCDA CDABA DCBAB" autocomplete="off" style="font-family:ui-monospace, Menlo, monospace; letter-spacing:0.08em;" oninput="this.nextElementSibling.textContent = cleanKey(this.value).length + ' / ' + (document.getElementById('asgCount').value || 0) + ' cevap'" />
        <small style="color:var(--muted);">0 / 20 cevap</small>
        <div class="row-actions"><button type="button" class="primary" onclick="createAssignment()"><img class="si" src="img/si-paylas.webp?v=4" alt="" /> Ödevi Ata</button></div>`;
        const t = document.getElementById("asgTitle"); if (t) t.value = keep.title;
      }
      document.getElementById("asgListWrap").innerHTML = `
        <h4 style="margin:14px 0 6px;">Atanan ödevler</h4>
        ${list.length ? list.map(a => {
          const el = eligibleStudentsFor(a);
          const subs = el.map(s => submissionOf(a, s.username)).filter(Boolean);
          const avg = subs.length ? subs.reduce((x, y) => x + Number(y.net), 0) / subs.length : null;
          const missing = el.filter(s => !submissionOf(a, s.username));
          return `<div class="asg-card ${a.active === false ? "" : "due-soon"}" style="${a.active === false ? "opacity:0.6;" : ""}">
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <span><strong>${escapeHtml(a.title)}</strong> <small style="color:var(--muted);">• ${escapeHtml(a.track)}${a.branch ? " / " + escapeHtml(a.branch) : ""} • ${escapeHtml(a.subject)}${a.topic ? " – " + escapeHtml(a.topic) : ""} • ${a.question_count} soru${a.due_date ? " • son gün " + escapeHtml(a.due_date) : ""}</small></span>
              <span class="pill ${subs.length === el.length && el.length ? "pill-green" : "pill-amber"}">${subs.length}/${el.length} teslim${avg !== null ? ` • ort. ${avg.toFixed(2)} net` : ""}</span>
            </div>
            <details style="margin-top:6px;"><summary style="font-size:0.82rem; cursor:pointer;">Sonuçlar</summary>
              <div class="table-wrap"><table><thead><tr><th>Öğrenci</th><th>Net</th><th>D/Y/B</th><th>Zaman</th></tr></thead><tbody>
                ${el.map(s => { const sb = submissionOf(a, s.username); return `<tr><td>${escapeHtml(s.name)}</td><td>${sb ? `<b>${Number(sb.net).toFixed(2)}</b>` : `<span class="pill pill-red">Teslim yok</span>`}</td><td>${sb ? `${sb.correct}/${sb.wrong}/${sb.blank}` : "-"}</td><td>${sb ? escapeHtml(fmtDateTimeTr(sb.submitted_at)) : "-"}</td></tr>`; }).join("")}
              </tbody></table></div>
              ${missing.length ? `<div style="font-size:0.8rem; margin-top:4px;">Teslim etmeyen: ${missing.map(s => escapeHtml(s.name)).join(", ")}</div>` : ""}
            </details>
            <div class="row-actions" style="margin-top:6px;">
              <button type="button" class="chip-btn" onclick="toggleAssignmentActive('${escapeHtml(a.id)}')">${a.active === false ? "Teslimi yeniden aç" : "Teslimi kapat"}</button>
              <button type="button" class="chip-btn" onclick="deleteAssignment('${escapeHtml(a.id)}')"><img class="si" src="img/si-sil.webp?v=4" alt="" /> Sil</button>
            </div>
          </div>`;
        }).join("") : `<div style="color:var(--muted); font-size:0.86rem;">Henüz ödev atanmadı.</div>`}`;
    }

    async function createAssignment() {
      if (!currentUser || currentUser.role !== "teacher") return;
      const v = id => (document.getElementById(id)?.value || "").trim();
      const title = v("asgTitle"), track = v("asgTrack") || "LGS", branch = v("asgBranch"), subject = v("asgSubject");
      const topicRaw = v("asgTopic");
      const count = Math.round(Number(v("asgCount")) || 0);
      const key = cleanKey(v("asgKey"));
      const due = v("asgDue");
      if (!title) return alert("Ödev başlığını yazın.");
      if (count < 1 || count > 200) return alert("Soru sayısı 1–200 arasında olmalı.");
      if (key.length !== count) return alert(`Cevap anahtarında ${key.length} cevap var, soru sayısı ${count}. Lütfen eşitleyin.`);
      if (track === "LGS" && /E/.test(key)) return alert("LGS testlerinde E şıkkı yok; anahtarı kontrol edin.");
      const row = { title, track, branch, subject, topic: topicRaw ? matchCatalogTopic(subject, topicRaw) : "", question_count: count, answer_key: key, due_date: due || null, active: true, created_by: currentUser.username || "" };
      try {
        if (usingCloudData()) {
          const newId = (crypto.randomUUID ? crypto.randomUUID() : null);
          const ins = newId ? { ...row, id: newId } : row;
          const { error } = await supaClient.from("assignments").insert(ins);
          if (error) throw new Error(error.message);
          row.id = newId;
          if (!newId) await loadExtrasFromCloud();
        } else {
          row.id = "asg_" + Date.now();
        }
        if (row.id) state.assignments = [{ ...row, created_at: new Date().toISOString() }, ...(state.assignments || [])];
        saveState();
        ["asgTitle", "asgTopic", "asgKey"].forEach(i => { const el = document.getElementById(i); if (el) el.value = ""; });
        const kc = document.getElementById("asgKey")?.nextElementSibling; if (kc) kc.textContent = "0 cevap";
        renderTeacherAssignments();
        showNotice(`Ödev atandı: ${eligibleStudentsFor(row).length} öğrenci. Telegram'a bağlı öğrencilere bildirim gitti.`);
      } catch (err) {
        alert("Ödev atanamadı: " + (err.message || ""));
      }
    }

    async function toggleAssignmentActive(id) {
      const a = (state.assignments || []).find(x => x.id === id);
      if (!a) return;
      const next = a.active === false;
      if (usingCloudData()) {
        const { error } = await supaClient.from("assignments").update({ active: next }).eq("id", id);
        if (error) return alert(error.message);
      }
      a.active = next;
      saveState();
      renderTeacherAssignments();
    }

    async function deleteAssignment(id) {
      const a = (state.assignments || []).find(x => x.id === id);
      if (!a) return;
      if (!await uiConfirm(`"${a.title}" ödevi ve tüm öğrenci sonuçları kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`)) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("assignments").delete().eq("id", id);
        if (error) return alert(error.message);
      }
      state.assignments = (state.assignments || []).filter(x => x.id !== id);
      state.submissions = (state.submissions || []).filter(x => x.assignment_id !== id);
      saveState();
      renderTeacherAssignments();
    }

    // =========================================================
    // OTOMATİK HAFTALIK YEDEKLER (Süper Admin)
    // =========================================================
    let backupsCache = [];
    async function renderBackups() {
      const box = document.getElementById("backupsBox");
      if (!box || !currentUser?.superAdmin) return;
      if (!usingCloudData()) {
        box.innerHTML = `<div class="info-box" style="margin:0;">Otomatik yedekler güvenli girişte (Supabase) çalışır. Yerel modda "Tam Sistem Yedeği İndir (.json)" düğmesini kullanın.</div>`;
        return;
      }
      box.innerHTML = `<div style="color:var(--muted);">Yedekler yükleniyor…</div>`;
      const { data, error } = await supaClient.from("backups").select("id, created_at, kind, counts").order("created_at", { ascending: false }).limit(12);
      if (error) { box.innerHTML = `<div class="alert-box">Yedek listesi okunamadı: ${escapeHtml(error.message)}</div>`; return; }
      backupsCache = data || [];
      const students = state.students.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"));
      box.innerHTML = `
        <small style="color:var(--muted); display:block; margin-bottom:8px;">Her pazar 03:00'te tüm veriler (öğrenciler, günlük kayıtlar, denemeler, koçluk notları, ödevler) otomatik yedeklenir; son 8 yedek saklanır. Yanlışlıkla silinen bir öğrencinin verisini buradan geri yükleyebilirsiniz.</small>
        <div class="row-actions" style="margin-top:0;"><button type="button" class="primary" onclick="makeBackupNow()"><img class="si" src="img/si-kaydet.webp?v=4" alt="" /> Şimdi yedek al</button></div>
        <div class="table-wrap"><table><thead><tr><th>Tarih</th><th>Tür</th><th>İçerik</th><th></th></tr></thead><tbody>
          ${backupsCache.map(b => `<tr><td>${escapeHtml(fmtDateTimeTr(b.created_at))}</td><td>${b.kind === "auto" ? "Otomatik" : "Elle"}</td><td style="font-size:0.78rem;">${escapeHtml(Object.entries(b.counts || {}).map(([k, v]) => `${k}: ${v}`).join(" • ") || "—")}</td>
            <td style="white-space:nowrap;"><button type="button" class="chip-btn" onclick="downloadBackup(${b.id})"><img class="si" src="img/si-indir.webp?v=4" alt="" /> JSON</button> <button type="button" class="chip-btn" onclick="runBackupRestoreTest(${b.id})" title="Canlı veriye dokunmadan geri yüklenebilirliği dener">🧪 Prova</button></td></tr>`).join("") || `<tr><td colspan="4" style="color:var(--muted);">Henüz yedek yok.</td></tr>`}
        </tbody></table></div>
        ${backupsCache.length ? `
        <h4 style="margin:12px 0 6px;">Bir öğrencinin verisini geri yükle</h4>
        <div class="grid" style="grid-template-columns: 1fr 1fr auto; align-items:end;">
          <div><label for="restoreBackupSel">Yedek</label><select id="restoreBackupSel">${backupsCache.map(b => `<option value="${b.id}">${escapeHtml(fmtDateTimeTr(b.created_at))}</option>`).join("")}</select></div>
          <div><label for="restoreStudentSel">Öğrenci</label><select id="restoreStudentSel">${students.map(s => `<option value="${escapeHtml(s.username)}">${escapeHtml(s.name)} (${escapeHtml(s.studentNo || "")})</option>`).join("")}</select></div>
          <button type="button" class="success" onclick="restoreStudentFromBackup()">♻️ Geri yükle</button>
        </div>
        <small style="color:var(--muted);">Günlük kayıtlar, denemeler ve koçluk verisi yedekteki hâliyle yeniden yazılır; yedekte olmayan yeni kayıtlar silinmez.</small>` : ""}`;
    }

    async function makeBackupNow() {
      const { error } = await supaClient.rpc("make_backup", { p_kind: "manual" });
      if (error) return alert("Yedek alınamadı: " + error.message);
      showNotice("Yedek alındı.");
      renderBackups();
    }

    async function fetchBackupPayload(id) {
      const { data, error } = await supaClient.from("backups").select("payload, created_at").eq("id", id).single();
      if (error) throw new Error(error.message);
      return data;
    }

    async function downloadBackup(id) {
      try {
        const d = await fetchBackupPayload(id);
        const blob = new Blob([JSON.stringify(d.payload, null, 1)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `LGS_YKS_Yedek_${String(d.created_at).slice(0, 10)}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      } catch (err) { alert("İndirilemedi: " + err.message); }
    }

    async function restoreStudentFromBackup() {
      if (!currentUser?.superAdmin) return alert("Yedekten geri yüklemeyi yalnızca Süper Admin yapabilir.");
      const id = Number(document.getElementById("restoreBackupSel")?.value);
      const username = document.getElementById("restoreStudentSel")?.value;
      if (!id || !username) return;
      try {
        const d = await fetchBackupPayload(id);
        const p = d.payload || {};
        const logs = (p.daily_logs || []).filter(r => r.student_username === username);
        const exams = (p.exam_results || []).filter(r => r.student_username === username);
        const coach = (p.student_coaching || []).filter(r => r.student_username === username);
        if (!logs.length && !exams.length && !coach.length) return alert("Bu yedekte bu öğrenciye ait veri yok.");
        if (!await uiConfirm(`${fmtDateTimeTr(d.created_at)} yedeğinden geri yüklenecek: ${logs.length} günlük kayıt, ${exams.length} deneme, ${coach.length ? "koçluk notları" : "koçluk notu yok"}. Bu öğrencinin aynı günlere ait mevcut kayıtlarının üzerine yazılacak. Devam edilsin mi?`)) return;
        const strip = r => { const { id: _i, ...rest } = r; return rest; };
        if (logs.length) { const { error } = await supaClient.from("daily_logs").upsert(logs.map(strip), { onConflict: "student_username,log_date" }); if (error) throw error; }
        if (exams.length) { const { error } = await supaClient.from("exam_results").upsert(exams, { onConflict: "id" }); if (error) throw error; }
        if (coach.length) { const { error } = await supaClient.from("student_coaching").upsert(coach, { onConflict: "student_username" }); if (error) throw error; }
        await syncFromSupabase(false, "Öğrencinin verisi yedekten geri yüklendi.");
      } catch (err) {
        alert("Geri yüklenemedi: " + (err.message || ""));
      }
    }

    // =========================================================
    // BRANŞ ÖĞRETMENLERİ • KAYNAK KİTAPLAR • ÖDEV TAKİP PLANI
    // =========================================================
    const ALL_SUBJECTS = Array.from(new Set([...ORTA_SUBJECTS, ...LGS_SUBJECTS, ...LISE_SUBJECTS, ...YKS_SUBJECTS]));

    function teacherRec(username) {
      return state.teachers.find(t => t.username === username) || null;
    }
    function canTeachSubject(subject) { return mySubjectsList().includes(subject); }

    function inAudience(stu, x) {
      return inferStudentTrack(stu) === x.track && (!x.branch || stu.branch === x.branch) && (!x.student_username || stu.username === x.student_username);
    }
    function hwAudience(h) { return state.students.filter(s => inAudience(s, h)); }
    function hwDone(h, username) {
      return Boolean((state.homeworkStatus || []).find(x => x.homework_id === h.id && x.student_username === username && x.done));
    }
    function hwStatusRow(h, username) {
      return (state.homeworkStatus || []).find(x => x.homework_id === h.id && x.student_username === username) || null;
    }
    function hwParentChecked(h, username) { return Boolean(hwStatusRow(h, username)?.parent_checked); }


    async function toggleParentCheck(id) {
      if (!currentUser || currentUser.role !== "parent") return;
      const stu = getLinkedStudentForParent();
      const h = (state.bookHomeworks || []).find(x => x.id === id);
      if (!stu || !h) return;
      state.homeworkStatus = state.homeworkStatus || [];
      const st = hwStatusRow(h, stu.username);
      const next = !(st && st.parent_checked);
      const row = {
        homework_id: id, student_username: stu.username,
        done: st ? Boolean(st.done) : false, done_at: st?.done_at || new Date().toISOString(),
        parent_checked: next, parent_checked_at: next ? new Date().toISOString() : null
      };
      if (usingCloudData()) {
        if (navigator.onLine === false) return alert("İnternet yokken işaretlenemiyor.");
        const { error } = await supaClient.from("homework_status").upsert(row, { onConflict: "homework_id,student_username" });
        if (error) return alert(error.message);
      }
      if (st) Object.assign(st, row); else state.homeworkStatus.push(row);
      saveState();
      renderParentHomeworkCheck(stu); renderParentKonuGrid(stu);
      if (next) showNotice("Teşekkürler! Kontrol bilgisi öğretmene iletildi.");
    }

    function bookOf(h) { return (state.books || []).find(b => b.id === h.book_id) || null; }
    function newUuid() {
      return crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => (Math.random() * 16 | 0).toString(16));
    }
    function audienceLabel(x) {
      if (x.student_username) { const s = state.students.find(z => z.username === x.student_username); return s ? s.name : x.student_username; }
      return x.branch ? `${x.track} / ${x.branch}` : `Tüm ${x.track}`;
    }


    // ---------- Süper Admin: branş öğretmeni ataması ----------


    // ---------- Öğretmen: Ödev Planı sekmesi ----------
    const TSTAT = {
      complete: { label: "Tam", icon: "✔", cls: "pill-green" },
      partial: { label: "Eksik", icon: "½", cls: "pill-amber" },
      missing: { label: "Yapmadı", icon: "✘", cls: "pill-red" }
    };

    function trackSubjectOptions(track) {
      const subs = mySubjectsList();
      return getDailySubjectsForTrack(track).filter(s => subs.includes(s));
    }

    function bkTracks() {
      if (saFull()) return TRACKS.slice();
      const trackOfBr = br => inferStudentTrack(state.students.find(s => s.branch === br) || { branch: br });
      return TRACKS.filter(t => myClassPairs().some(r => trackOfBr(r.branch) === t && getDailySubjectsForTrack(t).includes(r.subject)));
    }
    function renderBookForm(force = false) {
      const wrap = document.getElementById("bookFormWrap");
      if (!wrap) return;
      const subs = mySubjectsList();
      wrap.closest("details")?.classList.toggle("hidden", !subs.length);
      if (!subs.length) return;
      const myTracks = bkTracks();
      if (!myTracks.length) { wrap.innerHTML = `<div class="info-box">Size atanmış ders/şube yok; kitap ekleyemezsiniz.</div>`; return; }
      let track = document.getElementById("bkTrack")?.value || (myTracks.includes("LGS") ? "LGS" : myTracks[0]);
      if (!myTracks.includes(track)) track = myTracks[0];
      if (!force && document.getElementById("bkTitle") && wrap.dataset.track === track) return;
      const keep = { title: document.getElementById("bkTitle")?.value || "", pub: document.getElementById("bkPub")?.value || "" };
      wrap.dataset.track = track;
      const branches = Array.from(new Set(state.students.filter(s => inferStudentTrack(s) === track).map(s => s.branch).filter(Boolean))).sort();
      const studs = state.students.filter(s => inferStudentTrack(s) === track).sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"));
      const tsubs = trackSubjectOptions(track);
      wrap.innerHTML = `
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); align-items:end;">
          <div><label for="bkTitle">Kitap adı</label><input id="bkTitle" placeholder="Örn: Matematik Soru Bankası" /></div>
          <div><label for="bkPub">Yayınevi</label><input id="bkPub" placeholder="Örn: Hız Yayınları" /></div>
          <div><label for="bkTrack">Kademe</label><select id="bkTrack" onchange="renderBookForm(true)">${myTracks.map(t => `<option value="${t}" ${t === track ? "selected" : ""}>${trackShort(t)}</option>`).join("")}</select></div>
          ${track === "ORTA" || track === "LISE" ? `<div><label for="bkGrade">Sınıf düzeyi</label><select id="bkGrade">${(track === "ORTA" ? [5, 6, 7] : [9, 10, 11]).map(g => `<option value="${g}">${g}. sınıf</option>`).join("")}</select></div>` : ""}
          <div><label for="bkSubject">Ders</label><select id="bkSubject" onchange="bkRefreshAud()">${tsubs.map(s => `<option>${escapeHtml(s)}</option>`).join("") || `<option value="">Bu kademede dersiniz yok</option>`}</select></div>
          <div><label for="bkUnits">Toplam</label><input id="bkUnits" type="number" min="0" max="2000" value="40" inputmode="numeric" /></div>
          <div><label for="bkUnitLabel">Birim</label><select id="bkUnitLabel"><option>Test</option><option>Sayfa</option><option>Ünite</option><option>Deneme</option></select></div>
        </div>
        <div id="bkAudWrap"></div>
        <label style="display:flex; gap:6px; align-items:center; margin-top:8px; font-weight:500;"><input type="checkbox" id="bkNumbered" /> Ayrıca numaralı birimleri de liste olarak ekle (Test 1, Test 2 … toplam kadar) — isteğe bağlı</label>
        <small style="color:var(--muted);">Dersin tüm üniteleri/konuları otomatik eklenir; listede olmayanları ödev verirken ekleyebilirsiniz.</small>
        <div class="row-actions"><button type="button" class="primary" onclick="createBook()">📗 Kitabı Ata</button></div>`;
      document.getElementById("bkTitle").value = keep.title;
      document.getElementById("bkPub").value = keep.pub;
      bkRefreshAud();
    }

    async function createBook() {
      const v = id => (document.getElementById(id)?.value || "").trim();
      const track = v("bkTrack") || "LGS";
      const base = {
        title: v("bkTitle"), publisher: v("bkPub"), subject: v("bkSubject"), track,
        total_units: Math.max(0, Math.round(Number(v("bkUnits")) || 0)),
        unit_label: v("bkUnitLabel") || "Test", created_by: currentUser.username || "",
        grade: Number(v("bkGrade")) || (row_trackGrade(track)) || null
      };
      if (!base.title) return alert("Kitap adını yazın.");
      if (!base.subject || !canTeachSubject(base.subject)) return alert("Bu derste kitap atama yetkiniz yok.");
      base.units = defaultBookUnits(base.subject, base.unit_label, base.total_units, Boolean(document.getElementById("bkNumbered")?.checked), base.grade);
      const mode = window._bkMode || "class";
      let targets = [];
      if (mode === "person") {
        targets = [...(window._bkSel || [])].map(u => state.students.find(s => s.username === u)).filter(Boolean).map(s => ({ branch: s.branch || "", student_username: s.username }));
        if (!targets.length) return alert("Kişisel kitap için en az bir öğrenci seçin.");
      } else {
        if (window._bkAll && saFull()) targets = [{ branch: "", student_username: "" }];
        else targets = [...(window._bkSelBr || [])].map(b => ({ branch: b, student_username: "" }));
        if (!targets.length) return alert("En az bir şube seçin.");
      }
      const bad = targets.find(t => !saFull() && !canTeachIn(base.subject, t.branch));
      if (bad) return alert(`${base.subject} dersine ${bad.branch} şubesinde atanmadınız.`);
      const rows = targets.map(t => ({ id: newUuid(), ...base, ...t }));
      if (usingCloudData()) {
        const { error } = await supaClient.from("books").insert(rows);
        if (error) return alert("Kitap eklenemedi: " + error.message);
      }
      const now = new Date().toISOString();
      state.books = [...rows.map(r => ({ ...r, created_at: now })), ...(state.books || [])];
      saveState();
      ["bkTitle", "bkPub"].forEach(i => { const el = document.getElementById(i); if (el) el.value = ""; });
      window._bkSel = new Set(); window._bkSelBr = new Set(); window._bkAll = false;
      renderBookList(); renderHomeworkForm(); bkRefreshAud();
      showNotice(`📗 "${base.title}" ${rows.length > 1 ? rows.length + " " + (mode === "person" ? "öğrenciye" : "şubeye") : audienceLabel(rows[0])} için eklendi; ${base.units.length} ünite/konu otomatik geldi.`);
    }

    async function deleteBook(id) {
      const b = (state.books || []).find(x => x.id === id);
      if (!b || !canTeachSubject(b.subject)) return;
      if (!await uiConfirm(`"${b.title}" kitabı ve bu kitaptan verilen tüm ödevler kalıcı olarak silinsin mi?`)) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("books").delete().eq("id", id);
        if (error) return alert(error.message);
      }
      const hwIds = new Set((state.bookHomeworks || []).filter(h => h.book_id === id).map(h => h.id));
      state.books = state.books.filter(x => x.id !== id);
      state.bookHomeworks = (state.bookHomeworks || []).filter(h => h.book_id !== id);
      state.homeworkStatus = (state.homeworkStatus || []).filter(s => !hwIds.has(s.homework_id));
      saveState();
      renderTeacherHomework();
    }

    function myBooks() {
      const subs = mySubjectsList();
      return (state.books || []).filter(b => subs.includes(b.subject));
    }

    /** Kitap eklenince dersin tüm üniteleri (konu kataloğu) otomatik gelir. */
    function row_trackGrade(t) { return t === "LGS" ? 8 : (t === "YKS" ? 12 : 0); }
    function defaultBookUnits(subject, unitLabel, total, includeNumbered = false, grade = 0) {
      const units = getTopicsForSubject(subject, grade || 0).map(name => ({ name }));
      if (includeNumbered) {
        const n = Math.min(80, Math.max(0, Number(total) || 0));
        for (let i = 1; i <= n; i++) units.push({ name: `${unitLabel || "Test"} ${i}` });
      }
      return units;
    }
    function bookUnits(b) {
      return Array.isArray(b?.units) ? b.units : [];
    }

    async function saveBookUnits(id) {
      const b = (state.books || []).find(x => x.id === id);
      if (!b || !canTeachSubject(b.subject)) return;
      const lines = (document.getElementById("bkUnits_" + id)?.value || "").split("\n").map(s => s.trim()).filter(Boolean).slice(0, 80);
      const units = lines.map(name => ({ name: name.slice(0, 80) }));
      if (usingCloudData()) {
        const { error } = await supaClient.from("books").update({ units }).eq("id", id);
        if (error) return alert(error.message);
      }
      b.units = units;
      saveState();
      renderBookList();
      renderHomeworkForm();
      showNotice(`${b.title}: ${units.length} ünite kaydedildi.`);
    }

    async function updateBookHomework(id, patch) {
      const h = (state.bookHomeworks || []).find(x => x.id === id);
      if (!h || !canTeachSubject(h.subject)) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("book_homeworks").update(patch).eq("id", id);
        if (error) return alert(error.message);
      }
      Object.assign(h, patch);
      saveState();
      renderHomeworkTracking();
      renderHomeworkCheck();
      showNotice("Ödev güncellendi.");
    }

    async function deleteBookHomework(id) {
      const h = (state.bookHomeworks || []).find(x => x.id === id);
      if (!h || !canTeachSubject(h.subject)) return;
      if (!await uiConfirm(`"${h.title}" ödevi ve öğrencilerin işaretleri silinsin mi?`)) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("book_homeworks").delete().eq("id", id);
        if (error) return alert(error.message);
      }
      state.bookHomeworks = state.bookHomeworks.filter(x => x.id !== id);
      state.homeworkStatus = (state.homeworkStatus || []).filter(s => s.homework_id !== id);
      saveState();
      renderHomeworkTracking();
    }


    function renderBranchStudentView() {
      const box = document.getElementById("branchStudentsWrap");
      if (!box) return;
      const subs = currentUser.superAdmin ? [] : mySubjectsList();
      const brs = myTeachBranches();
      if (!subs.length) { box.closest("details")?.classList.add("hidden"); return; }
      box.closest("details")?.classList.remove("hidden");
      const studs = state.students.filter(s => !brs.length || brs.includes(s.branch))
        .filter(s => getDailySubjectsForTrack(inferStudentTrack(s)).some(x => subs.includes(x)))
        .sort((a, b) => String(a.branch).localeCompare(String(b.branch)) || String(a.name).localeCompare(String(b.name), "tr"));
      if (!studs.length) { box.innerHTML = `<div style="color:var(--muted);">Şubelerinizde öğrenci yok.</div>`; return; }
      box.innerHTML = subs.map(sub => {
        const rows = studs.filter(s => getDailySubjectsForTrack(inferStudentTrack(s)).includes(sub) && canTeachIn(sub, s.branch)).map(s => {
          const ex = studentExamsSorted(s).find(e => e.subjects && e.subjects[sub] && typeof e.subjects[sub].net === "number");
          const weak = computeTopicWeakness(s).find(w => w.subject === sub);
          const hws = (state.bookHomeworks || []).filter(h => h.subject === sub && inAudience(s, h));
          const hd = hws.filter(h => hwDone(h, s.username)).length;
          const late = hws.filter(h => !hwDone(h, s.username) && h.due_date && h.due_date < todayStr(0)).length;
          const solved = state.logs.filter(l => (l.studentId === s.id || l.username === s.username) && l.date >= todayStr(-6)).reduce((a, l) => a + (Number(l.counts?.[sub]) || 0), 0);
          return `<tr><td><strong>${escapeHtml(s.name)}</strong> <small style="color:var(--muted);">${escapeHtml(s.branch)}</small></td>
            <td>${ex ? Number(ex.subjects[sub].net).toFixed(2) : "-"}</td><td>${solved}</td>
            <td>${weak ? `${escapeHtml(weak.topic)} <small>(${weak.wrong})</small>` : "-"}</td>
            <td>${hws.length ? `<span class="pill ${late ? "pill-red" : (hd === hws.length ? "pill-green" : "pill-amber")}">${hd}/${hws.length}${late ? ` • ${late} gecikme` : ""}</span>` : "-"}</td></tr>`;
        }).join("");
        return rows ? `<h4 style="margin:10px 0 4px;">${escapeHtml(sub)}</h4><div class="table-wrap"><table><thead><tr><th>Öğrenci</th><th>Son deneme neti</th><th>Bu hafta soru</th><th>En zayıf konu</th><th>Ödev</th></tr></thead><tbody>${rows}</tbody></table></div>` : "";
      }).join("");
    }

    // ---------- Öğrenci: Ödev Planı ----------
    function myHomeworks(stu) {
      return (state.bookHomeworks || []).filter(h => inAudience(stu, h));
    }


    async function toggleHomeworkDone(id) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      { const hh = (state.bookHomeworks || []).find(x => x.id === id); if (hh && hwLocked(hh)) { alert(`⏰ Bu ödevin son giriş süresi doldu (${hwDeadlineText(hh)}). Öğretmenine haber ver.`); return renderStudentHomework(); } }
      state.homeworkStatus = state.homeworkStatus || [];
      let st = state.homeworkStatus.find(x => x.homework_id === id && x.student_username === stu.username);
      const next = !(st && st.done);
      const row = { homework_id: id, student_username: stu.username, done: next, done_at: new Date().toISOString(), parent_checked: Boolean(st?.parent_checked), parent_checked_at: st?.parent_checked_at || null };
      const keepTeacher = st ? { teacher_status: st.teacher_status || null, teacher_note: st.teacher_note || "", checked_by: st.checked_by || null, checked_at: st.checked_at || null } : {};
      if (usingCloudData()) {
        if (navigator.onLine === false) { alert("İnternet yokken işaretlenemiyor; bağlantı gelince tekrar dene."); return renderStudentHomework(); }
        const { error } = await supaClient.from("homework_status").upsert(row, { onConflict: "homework_id,student_username" });
        if (error) { alert(error.message); return renderStudentHomework(); }
      }
      if (st) Object.assign(st, row, keepTeacher); else state.homeworkStatus.push(row);
      saveState();
      renderStudentHomework();
      if (next) showNotice("Ödev tamamlandı olarak işaretlendi ✅");
    }

    // ---------- Veli & mentör özeti ----------

    // =========================================================
    // ÖDEV PLANI — sade çalışma alanı (Kontrol • Ödev Ver • Takip • Kitaplar • Öğrencilerim)
    // =========================================================
    const HW_TABS = [
      ["kontrol", "Kontrol Et"], ["check", "✅ Kontrol Et"], ["give", "Ödev Ver"], ["test", "🧾 Cevap Anahtarlı Test"], ["track", "📊 Takip"], ["books", "Kitaplarım"], ["curr", "📚 Müfredat"], ["pool", "🧩 Soru Havuzu"], ["students", "🔎 Öğrencilerim"]
    ];
    let hwDraft = { classes: new Set(), bookId: "", units: new Set(), track: "" };
    let hwCheckFilter = "all";

    function renderTeacherHomework() {
      const card = document.getElementById("teacherHomeworkCard");
      if (!card || currentUser?.role !== "teacher") return;
      const subs = mySubjectsList();
      const canGive = subs.length > 0;
      let tab = state.hwSubTab || (canGive ? "kontrol" : "check");
      if (canGive && (tab === "check" || tab === "track")) tab = "kontrol";
      if (!canGive && (tab === "give" || tab === "books" || tab === "pool" || tab === "test" || tab === "kontrol")) tab = "check";
      if (tab === "students" && (currentUser.superAdmin || !canGive)) tab = "check";

      renderHwHeader();
      const nav = document.getElementById("hwSubNav");
      if (nav) {
        const HW_MAIN = { kontrol: ["nv-yoklama", "Öğrenci × ödev tablosu"], give: ["nv-odev", "Sınıfa ya da öğrenciye"], books: ["nv-kutuphane", "Kaynak kitaplar"] };
        const okTabs = HW_TABS.filter(([k]) => (canGive ? (k !== "check" && k !== "track") : (k !== "give" && k !== "books" && k !== "pool" && k !== "test" && k !== "kontrol")) && (k !== "students" || (canGive && !currentUser.superAdmin)));
        const mains = okTabs.filter(([k]) => HW_MAIN[k]), rest = okTabs.filter(([k]) => !HW_MAIN[k]);
        nav.innerHTML = (mains.length ? `<div class="hw-main">${mains.map(([k, label]) => `<button type="button" class="hw-main-btn ${k === tab ? "on" : ""}" onclick="switchHwSubTab('${k}')"><img src="img/${HW_MAIN[k][0]}.webp?v=4" alt="" /><span><b>${label}</b><small>${HW_MAIN[k][1]}</small></span></button>`).join("")}</div>` : "")
          + (rest.length ? `<div class="hw-more"><span class="hw-more-l">Diğer araçlar:</span>${rest.map(([k, label]) => `<button type="button" class="chip-btn ${k === tab ? "hw-tab-on" : ""}" onclick="switchHwSubTab('${k}')">${label}</button>`).join("")}</div>` : "");
      }
      HW_TABS.forEach(([k]) => document.getElementById("hwPane_" + k)?.classList.toggle("hidden", k !== tab));
      renderHwHub(canGive);
      document.getElementById("hwTeacherInfo")?.classList.toggle("hidden", canGive);
      if (tab === "kontrol") renderKonuCheck();
      if (tab === "check") renderHomeworkCheck();
      if (tab === "give") renderHomeworkForm();
      if (tab === "track") renderHomeworkTracking();
      if (tab === "books") { renderBookForm(); renderBookList(); }
      if (tab === "students") renderBranchStudentView();
      if (tab === "curr") renderCurriculumPane();
      if (tab === "pool") renderPracticePane();
      if (tab === "test") renderTeacherAssignments();
      const kcLink = document.getElementById("hwKonuLink");
      if (kcLink) kcLink.classList.toggle("hidden", !canGive);
    }

    function konuVisible() { return currentUser?.role === "teacher" && state.activeTeacherTab === "homework" && (state.hwSubTab || "kontrol") === "kontrol" && mySubjectsList().length > 0; }
    function renderHwHub(canGive) {
      const el = document.getElementById("hwHub"); if (!el) return;
      if (!canGive) { el.innerHTML = ""; return; }
      let pend = 0, photos = 0, today = 0;
      try { pend = pendingChecks().length; photos = pendingPhotoChecks().length; today = myCheckableHws().filter(h => h.due_date === todayStr(0)).length; } catch (_) {}
      const c = (icon, n, t, fn, cls) => `<button type="button" class="hub-c ${cls} ${n ? "" : "zero"}" onclick="${fn}">${si(icon, "si-lg")}<span><b>${n}</b><small>${t}</small></span></button>`;
      el.innerHTML = c("onay", pend, "kontrol bekliyor", "state.hwSubTab='kontrol'; kcState.view='book'; bcState.range='14'; renderTeacherHomework()", "hub-blue")
        + c("goster", photos, "fotoğraflı ödev", "openPhotoCheck()", "hub-violet")
        + c("bekliyor", today, "bugün teslim", "state.hwSubTab='kontrol'; kcState.view='book'; renderTeacherHomework()", "hub-amber")
        + (() => { const mine = new Set(state.students.map(x => x.username)); const n = (state.helpRequests || []).filter(x => x.status === "open" && mine.has(x.student_username)).length; return c("mesaj", n, "öğrenci sorusu", "kbOpen('help')", "hub-green"); })()
        + `<button type="button" class="hub-c hub-star" onclick="openIndividualHw([])">${si("yildiz", "si-lg")}<span><b>Kişiye özel</b><small>tek öğrenciye ödev</small></span></button>`;
    }
    function renderHwHeader() {
      const subs = mySubjectsList();
      const canGive = subs.length > 0;
      const info = document.getElementById("hwTeacherInfo");
      if (info) {
        const today = todayStr(0);
        const list = checkableHomeworks();
        const dueToday = list.filter(h => h.due_date === today).length;
        let waitingStudents = 0, lateUnchecked = 0;
        list.filter(h => h.due_date && h.due_date <= today).forEach(h => {
          const n = hwAudience(h).filter(s => hwCanCheckStudent(h, s) && !hwStatusRow(h, s.username)?.teacher_status).length;
          waitingStudents += n;
          if (n && h.due_date < today) lateUnchecked++;
        });
        info.innerHTML = `
          <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
            <span><strong>${escapeHtml(currentUser.name || "")}</strong> • ${canGive ? escapeHtml(currentUser.superAdmin ? "Tüm dersler (Süper Admin)" : subs.join(", ")) : "Ders atanmadı (yalnızca mentör görünümü)"}</span>
            <span class="pill pill-blue">Bugün kontrol: ${dueToday} ödev</span>
            <span class="pill ${waitingStudents ? "pill-amber" : "pill-green"}">Kontrol bekleyen: ${waitingStudents} öğrenci</span>
            ${lateUnchecked ? `<span class="pill pill-red">Kontrolü geciken: ${lateUnchecked} ödev</span>` : ""}${hwHeaderStreakPill()}
          </div>`;
      }
    }

    function switchHwSubTab(k) {
      state.hwSubTab = k;
      saveState();
      renderTeacherHomework();
    }

    function checkableHomeworks() {
      const subs = mySubjectsList();
      const mentees = new Set(state.students.filter(s => (s.mentorUsername || "").toLowerCase() === String(currentUser.username || "").toLowerCase()).map(s => s.username));
      return (state.bookHomeworks || []).filter(h => currentUser.superAdmin || teachesHwAny(h) || hwAudience(h).some(s => mentees.has(s.username)))
        .sort((a, b) => String(b.due_date || "").localeCompare(String(a.due_date || "")) || String(a.subject).localeCompare(String(b.subject)));
    }

    function hwCheckCounts(h) {
      const aud = hwAudience(h).filter(s => hwCanCheckStudent(h, s));
      const c = { total: aud.length, complete: 0, partial: 0, missing: 0, none: 0, declared: 0 };
      aud.forEach(s => {
        const st = hwStatusRow(h, s.username);
        c[st?.teacher_status || "none"]++;
        if (st?.done) c.declared++;
      });
      return c;
    }

    // ---------- ✅ KONTROL ET ----------
    function renderHomeworkCheck() {
      const box = document.getElementById("hwCheckWrap");
      if (!box) return;
      if (hwCheckMode === "grid") return renderClassCheckGrid(box);
      const all = checkableHomeworks();
      if (!all.length) { box.innerHTML = hwModeSwitchHtml() + emptyStateHtml("✅", "Kontrol edilecek ödev yok", "Ödev verdiğinizde son gün geldiğinde burada sıraya girer."); return; }
      const today = todayStr(0);
      const pending = h => hwCheckCounts(h).none > 0;
      const groups = [
        ["⏰ Bugün kontrol", all.filter(h => h.due_date === today)],
        ["⚠️ Kontrolü geciken", all.filter(h => h.due_date && h.due_date < today && pending(h))],
        ["📅 Yaklaşan", all.filter(h => !h.due_date || h.due_date > today).sort((a, b) => String(a.due_date || "9").localeCompare(String(b.due_date || "9"))).slice(0, 8)],
        ["✔ Tamamlanan", all.filter(h => h.due_date && h.due_date < today && !pending(h)).slice(0, 6)]
      ].filter(([, l]) => l.length);
      const sel = document.getElementById("hwCheckSel")?.value || state.hwCheckSel;
      const h = all.find(x => x.id === sel) || groups[0]?.[1][0] || all[0];
      state.hwCheckSel = h.id;
      const cls = document.getElementById("hwCheckClass")?.value || "";
      const branches = Array.from(new Set(hwAudience(h).filter(s => hwCanCheckStudent(h, s)).map(s => s.branch))).sort();
      let aud = hwAudience(h).filter(s => (!cls || s.branch === cls) && hwCanCheckStudent(h, s))
        .sort((a, b) => String(a.branch).localeCompare(String(b.branch)) || String(a.name).localeCompare(String(b.name), "tr"));
      if (hwCheckFilter === "unchecked") aud = aud.filter(s => !hwStatusRow(h, s.username)?.teacher_status);
      if (hwCheckFilter === "declared") aud = aud.filter(s => hwStatusRow(h, s.username)?.done);
      const c = hwCheckCounts(h);
      const pct = c.total ? Math.round((c.total - c.none) / c.total * 100) : 0;
      const queue = all.filter(pending);
      const nextH = queue.find(x => x.id !== h.id);

      box.innerHTML = hwModeSwitchHtml() + `
        <div class="hw-check-layout">
          <div class="hw-queue">
            ${groups.map(([title, l]) => `<div class="hw-queue-title">${title} <small>(${l.length})</small></div>
              ${l.map(x => { const k = hwCheckCounts(x); const done = k.total - k.none;
                return `<button type="button" class="hw-queue-item ${x.id === h.id ? "on" : ""}" onclick="state.hwCheckSel='${escapeHtml(x.id)}'; const s=document.getElementById('hwCheckSel'); if(s) s.value='${escapeHtml(x.id)}'; renderHomeworkCheck();">
                  <span class="hw-q-sub">${escapeHtml(x.subject)} • ${escapeHtml(audienceLabel(x))}</span>
                  <span class="hw-q-title">${escapeHtml(x.title)}</span>
                  <span class="hw-q-meta">${x.due_date ? escapeHtml(x.due_date.slice(8) + "." + x.due_date.slice(5, 7)) : "—"} • ${done}/${k.total} kontrol${k.declared ? ` • ${k.declared} "yaptım"` : ""}</span>
                </button>`; }).join("")}`).join("")}
          </div>
          <div class="hw-check-main">
            <input type="hidden" id="hwCheckSel" value="${escapeHtml(h.id)}" />
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; align-items:flex-start;">
              <div>
                <div style="font-weight:800; font-size:1rem;">${escapeHtml(h.subject)} • ${escapeHtml(h.title)}</div>
                <div style="font-size:0.8rem; color:var(--muted);">${escapeHtml(bookOf(h)?.title || "")} • ${escapeHtml(audienceLabel(h))}${h.due_date ? " • son gün " + escapeHtml(formatTurkishLongDate(h.due_date)) : ""}${h.note ? " • 📝 " + escapeHtml(h.note) : ""}</div>
              </div>
              ${branches.length > 1 ? `<select id="hwCheckClass" onchange="renderHomeworkCheck()" style="max-width:160px;"><option value="">Tüm sınıflar</option>${branches.map(b => `<option ${b === cls ? "selected" : ""}>${escapeHtml(b)}</option>`).join("")}</select>` : ""}
            </div>
            <div class="wp-progress" style="margin-top:8px;"><span style="width:${pct}%"></span></div>
            <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px; font-size:0.8rem;">
              <span class="pill pill-green">✔ Tam ${c.complete}</span><span class="pill pill-amber">½ Eksik ${c.partial}</span><span class="pill pill-red">✘ Yapmadı ${c.missing}</span><span class="pill" style="background:var(--border); color:var(--text);">? Bekleyen ${c.none}</span>${(() => { const sc = hwScoreStats(h, hwAudience(h)); return sc.pct !== null ? `<span class="pill pill-blue">Sınıf başarısı %${sc.pct} <small>(${sc.n} sonuç)</small></span>` : ""; })()}
            </div>
            <div class="hw-filter-row">
              ${[["all", "Tümü"], ["unchecked", "Kontrol edilmeyen"], ["declared", "\"Yaptım\" diyen"]].map(([k, l]) => `<button type="button" class="chip-btn ${hwCheckFilter === k ? "hw-tab-on" : ""}" onclick="hwCheckFilter='${k}'; renderHomeworkCheck();">${l}</button>`).join("")}
            </div>
            <div class="hw-bulk">
              <button type="button" class="success" onclick="bulkHomeworkCheck('complete', 'declared')" title="Öğrencinin 'yaptım' işaretlediği ve henüz kontrol edilmemiş herkes">⚡ "Yaptım" diyenleri Tam say</button>
              <button type="button" class="chip-btn" onclick="bulkHomeworkCheck('complete', 'rest')">Kalanların hepsi Tam</button>
              <button type="button" class="chip-btn" onclick="bulkHomeworkCheck('missing', 'rest')">Kalanların hepsi Yapmadı</button>
              ${teachesHwAny(h) && (c.partial + c.missing) ? `<button type="button" class="chip-btn" onclick="giveMakeupHomework('${escapeHtml(h.id)}', document.getElementById('hwCheckClass')?.value || '')">🔁 Eksik/Yapmadı olanlara telafi (${c.partial + c.missing})</button>` : ""}
            </div>
            <div class="hw-student-list">
              ${aud.length ? aud.map(s => {
                const st = hwStatusRow(h, s.username);
                const t = st?.teacher_status;
                const u = escapeHtml(s.username);
                return `<div class="hw-stu-row ${t ? "st-" + t : ""}" data-u="${u}">
                  <div class="hw-stu-name"><strong>${escapeHtml(s.name)}</strong><small>${escapeHtml(s.branch)}${s.studentNo ? " • " + escapeHtml(s.studentNo) : ""}${st?.done ? " • ✅ yaptım dedi" : ""}${st?.parent_checked ? " • 👪 veli baktı" : ""}${hwScoreText(st) ? " • " + hwScoreText(st) : ""}</small>${hwPhotoThumb(st, "sm")}</div>
                  <div class="hw-seg" role="group" aria-label="${escapeHtml(s.name)} kontrol">
                    ${Object.entries(TSTAT).map(([k, v]) => `<button type="button" class="hw-seg-btn seg-${k} ${t === k ? "on" : ""}" onclick="setHomeworkCheck('${escapeHtml(h.id)}', ['${u}'], ${t === k ? "''" : `'${k}'`})" aria-pressed="${t === k}">${v.icon}<span> ${v.label}</span></button>`).join("")}
                  </div>
                  <div class="hw-note-wrap"><input class="hw-note" data-hw-note="${u}" value="${escapeHtml(st?.teacher_note || "")}" placeholder="not" onchange="setHomeworkCheck('${escapeHtml(h.id)}', ['${u}'], null, this.value)" />${hwPresetSelectHtml(h.id, s.username)}</div>
                </div>`;
              }).join("") : `<div style="color:var(--muted); padding:8px;">Bu filtrede öğrenci yok.</div>`}
            </div>
            <div class="row-actions" style="margin-top:8px;">
              ${nextH ? `<button type="button" class="primary" onclick="state.hwCheckSel='${escapeHtml(nextH.id)}'; hwCheckFilter='all'; document.getElementById('hwCheckSel').value='${escapeHtml(nextH.id)}'; renderHomeworkCheck(); document.getElementById('hwCheckWrap').scrollIntoView({behavior:'smooth'});">Sonraki ödev ➜ ${escapeHtml(nextH.subject)} • ${escapeHtml(nextH.title)}</button>` : `<span class="pill pill-green">Kontrol sırası bitti 👏</span>`}
              <small style="color:var(--muted); align-self:center;">Her dokunuş anında kaydedilir. Aynı düğmeye tekrar basmak işareti kaldırır. Telefonda satırı sağa kaydır: Tam, sola kaydır: Yapmadı. "Eksik/Yapmadı" veliye Telegram'dan bildirilir.</small>
            </div>
          </div>
        </div>`;
      bindHwSwipe(box, h.id);
      hydrateHwThumbs(box);
    }

    // ---------- 🏫 SINIF LİSTESİ (tablo) ile hızlı kontrol ----------
    let hwCheckMode = "grid";
    const GRID_CYCLE = [null, "complete", "partial", "missing"];
    const GRID_LOOK = {
      none: { icon: "?", cls: "g-none", label: "Kontrol edilmedi" },
      complete: { icon: "✔", cls: "g-complete", label: "Tamamladı" },
      partial: { icon: "½", cls: "g-partial", label: "Eksik" },
      missing: { icon: "✘", cls: "g-missing", label: "Yapmadı" }
    };

    function hwModeSwitchHtml() {
      return `<div class="chip-row" style="margin-bottom:10px;">
        <button type="button" class="chip-btn ${hwCheckMode === "grid" ? "hw-tab-on" : ""}" onclick="hwCheckMode='grid'; renderHomeworkCheck();">🏫 Sınıf listesi</button>
        <button type="button" class="chip-btn ${hwCheckMode === "single" ? "hw-tab-on" : ""}" onclick="hwCheckMode='single'; renderHomeworkCheck();"><img class="si" src="img/si-kopyala.webp?v=4" alt="" /> Ödev ödev</button>
      </div>`;
    }

    function renderClassCheckGrid(box) {
      const all = checkableHomeworks();
      const classes = Array.from(new Set(all.flatMap(h => hwAudience(h).filter(s => hwCanCheckStudent(h, s)).map(s => s.branch)).filter(Boolean)))
        .sort((a, b) => (myTeachBranches().includes(b) - myTeachBranches().includes(a)) || a.localeCompare(b, "tr"));
      if (!classes.length) { box.innerHTML = hwModeSwitchHtml() + emptyStateHtml("🏫", "Kontrol edilecek ödev yok", "Ödev verdiğinizde sınıf listesi burada açılır."); return; }
      const cls = classes.includes(state.hwGridClass) ? state.hwGridClass : classes[0];
      state.hwGridClass = cls;
      const subjects = Array.from(new Set(all.map(h => h.subject))).sort((a, b) => a.localeCompare(b, "tr"));
      const subj = subjects.includes(state.hwGridSubject) ? state.hwGridSubject : "";
      const range = state.hwGridRange || "recent";
      const today = todayStr(0);
      let cols = all.filter(h => hwAudience(h).some(s => s.branch === cls && hwCanCheckStudent(h, s)) && (!subj || h.subject === subj));
      if (range === "recent") cols = cols.filter(h => !h.due_date || (h.due_date >= todayStr(-14) && h.due_date <= todayStr(7)));
      if (range === "pending") cols = cols.filter(h => hwAudience(h).some(s => s.branch === cls && !hwStatusRow(h, s.username)?.teacher_status) && (!h.due_date || h.due_date <= today));
      cols = cols.sort((a, b) => String(a.due_date || "9").localeCompare(String(b.due_date || "9")) || String(a.subject).localeCompare(String(b.subject))).slice(-20);
      const students = state.students.filter(s => s.branch === cls).sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"));
      hwGridLast = { cls, subj, cols, students };

      const cell = (h, s) => {
        if (!inAudience(s, h) || !hwCanCheckStudent(h, s)) return `<td class="g-na">—</td>`;
        const st = hwStatusRow(h, s.username);
        const k = st?.teacher_status || "none";
        const look = GRID_LOOK[k];
        const tip = `${s.name} • ${h.subject} ${h.title}: ${look.label}${st?.done ? " • öğrenci: yaptım" : ""}${st?.parent_checked ? " • veli kontrol etti" : ""}${st?.teacher_note ? " • not: " + st.teacher_note : ""}${hwScoreText(st) ? " • " + hwScoreText(st) : ""}${st?.photo_path ? " • 📷 fotoğraf var" : ""}`;
        return `<td><button type="button" class="g-cell ${look.cls}" title="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}" onclick="cycleGridCell('${escapeHtml(h.id)}','${escapeHtml(s.username)}')">${look.icon}${st?.done ? `<i class="g-dot" title="öğrenci: yaptım"></i>` : ""}${st?.parent_checked ? `<i class="g-dot g-dot-p" title="veli kontrol etti"></i>` : ""}</button>${st?.photo_path ? `<button type="button" class="g-photo" title="Ödev fotoğrafını aç" data-p="${escapeHtml(st.photo_path)}" onclick="openHwPhoto(this.dataset.p)">📷</button>` : ""}</td>`;
      };
      const colStats = h => {
        const aud = hwAudience(h).filter(s => s.branch === cls && hwCanCheckStudent(h, s));
        const c = { complete: 0, partial: 0, missing: 0, none: 0 };
        aud.forEach(s => c[hwStatusRow(h, s.username)?.teacher_status || "none"]++);
        return c;
      };

      box.innerHTML = hwModeSwitchHtml() + `
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); align-items:end; margin-bottom:8px;">
          <div><label for="gridClass">Sınıf</label><select id="gridClass" onchange="state.hwGridClass=this.value; renderHomeworkCheck();">${classes.map(c => `<option ${c === cls ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}</select></div>
          <div><label for="gridSubject">Ders</label><select id="gridSubject" onchange="state.hwGridSubject=this.value; renderHomeworkCheck();"><option value="">Tüm dersler</option>${subjects.map(x => `<option ${x === subj ? "selected" : ""}>${escapeHtml(x)}</option>`).join("")}</select></div>
          <div><label for="gridRange">Gösterilen ödevler</label><select id="gridRange" onchange="state.hwGridRange=this.value; renderHomeworkCheck();">
            <option value="recent" ${range === "recent" ? "selected" : ""}>Son 2 hafta + bu hafta</option>
            <option value="pending" ${range === "pending" ? "selected" : ""}>Yalnızca kontrol bekleyen</option>
            <option value="all" ${range === "all" ? "selected" : ""}>Tümü (son 20)</option></select></div>
        </div>
        <div class="g-legend">Hücreye dokundukça değişir: <span class="g-cell g-none">?</span> Kontrol edilmedi → <span class="g-cell g-complete">✔</span> Tamamladı → <span class="g-cell g-partial">½</span> Eksik → <span class="g-cell g-missing">✘</span> Yapmadı → ? • <i class="g-dot"></i> öğrenci "yaptım" dedi • <i class="g-dot g-dot-p"></i> veli kontrol etti • 📷 öğrencinin fotoğrafı</div>
        <div class="row-actions" style="margin:4px 0 8px;"><button type="button" class="chip-btn" onclick="exportHwGridExcel()"><img class="si" src="img/si-indir.webp?v=4" alt="" /> Excel'e aktar</button><button type="button" class="chip-btn" onclick="printHwGrid()"><img class="si" src="img/si-yazdir.webp?v=4" alt="" /> Yazdır / PDF</button></div>
        ${!cols.length ? `<div style="color:var(--muted); padding:10px;">Bu seçimde ödev yok. "Gösterilen ödevler"i "Tümü" yapmayı deneyin.</div>` : `
        <div class="g-wrap"><table class="g-table">
          <thead>
            <tr><th class="g-sticky">Öğrenci (${students.length})</th>${cols.map(h => { const c = colStats(h);
              return `<th class="g-col ${h.due_date && h.due_date <= today && c.none ? "g-col-due" : ""}">
                <div class="g-col-sub">${escapeHtml(h.subject)}</div>
                <div class="g-col-title" title="${escapeHtml((bookOf(h)?.title || "") + " • " + h.title)}">${escapeHtml(h.title)}</div>
                <div class="g-col-date">${h.due_date ? escapeHtml(h.due_date.slice(8) + "." + h.due_date.slice(5, 7)) : "—"} • ${c.complete + c.partial + c.missing}/${c.complete + c.partial + c.missing + c.none}</div>
                <div class="g-col-act">
                  <button type="button" title="'Yaptım' diyenleri Tamamladı yap" onclick="gridColumnBulk('${escapeHtml(h.id)}','declared')">⚡</button>
                  <button type="button" title="Kontrol edilmeyenlerin hepsi Tamamladı" onclick="gridColumnBulk('${escapeHtml(h.id)}','complete')">✔</button>
                  <button type="button" title="Kontrol edilmeyenlerin hepsi Yapmadı" onclick="gridColumnBulk('${escapeHtml(h.id)}','missing')">✘</button>
                  ${teachesHwAny(h) && (c.partial + c.missing) ? `<button type="button" title="Eksik/Yapmadı olanlara telafi ödevi" onclick="giveMakeupHomework('${escapeHtml(h.id)}', state.hwGridClass)">🔁</button>` : ""}
                  <button type="button" title="Bu ödevi tek tek aç" onclick="state.hwCheckSel='${escapeHtml(h.id)}'; hwCheckMode='single'; renderHomeworkCheck();">↗</button>
                </div>
              </th>`; }).join("")}<th>Özet</th></tr>
          </thead>
          <tbody>
            ${students.map(s => {
              const mine = cols.filter(h => inAudience(s, h) && hwCanCheckStudent(h, s));
              const k = { complete: 0, partial: 0, missing: 0, none: 0 };
              mine.forEach(h => k[hwStatusRow(h, s.username)?.teacher_status || "none"]++);
              return `<tr><th class="g-sticky g-name"><strong>${escapeHtml(s.name)}</strong><small>${escapeHtml(s.studentNo || "")}</small>
                  <span class="g-row-act"><button type="button" title="Bu öğrencinin kontrol edilmemiş tüm ödevleri Tamamladı" onclick="gridRowBulk('${escapeHtml(s.username)}','complete')">✔ hepsi</button></span></th>
                ${cols.map(h => cell(h, s)).join("")}
                <td class="g-sum"><span class="g-s-c">${k.complete}</span>/<span class="g-s-p">${k.partial}</span>/<span class="g-s-m">${k.missing}</span>${k.none ? ` <small>?${k.none}</small>` : ""}</td></tr>`;
            }).join("")}
          </tbody>
        </table></div>`}
        <small style="color:var(--muted); display:block; margin-top:6px;">Her dokunuş anında kaydedilir. "Eksik" ve "Yapmadı" Telegram'a bağlı veliye bildirilir. Özet sütunu: tamamladı / eksik / yapmadı.</small>`;
    }

    async function cycleGridCell(hid, username) {
      const st = (state.homeworkStatus || []).find(x => x.homework_id === hid && x.student_username === username);
      const cur = st?.teacher_status || null;
      const next = GRID_CYCLE[(GRID_CYCLE.indexOf(cur) + 1) % GRID_CYCLE.length];
      await setHomeworkCheck(hid, [username], next === null ? "" : next);
    }

    async function gridColumnBulk(hid, mode) {
      const h = (state.bookHomeworks || []).find(x => x.id === hid);
      if (!h) return;
      const aud = hwAudience(h).filter(s => s.branch === state.hwGridClass && hwCanCheckStudent(h, s));
      const users = (mode === "declared"
        ? aud.filter(s => hwDone(h, s.username) && !hwStatusRow(h, s.username)?.teacher_status)
        : aud.filter(s => !hwStatusRow(h, s.username)?.teacher_status)).map(s => s.username);
      if (!users.length) return showNotice("Bu ödevde işaretlenecek öğrenci kalmadı.");
      const status = mode === "missing" ? "missing" : "complete";
      if (mode !== "declared" && !await uiConfirm(`${h.title}: kontrol edilmemiş ${users.length} öğrenci "${GRID_LOOK[status].label}" olarak işaretlensin mi?`)) return;
      setHomeworkCheck(hid, users, status);
    }

    async function gridRowBulk(username, status) {
      const cls = state.hwGridClass;
      const subj = state.hwGridSubject || "";
      const stu = state.students.find(s => s.username === username);
      if (!stu) return;
      const hws = checkableHomeworks().filter(h => inAudience(stu, h) && hwCanCheckStudent(h, stu) && hwAudience(h).some(s => s.branch === cls) && (!subj || h.subject === subj)
        && !hwStatusRow(h, username)?.teacher_status && (!h.due_date || h.due_date <= todayStr(0)));
      if (!hws.length) return showNotice(`${stu.name}: kontrol bekleyen (son günü gelmiş) ödev yok.`);
      if (!await uiConfirm(`${stu.name}: son günü gelmiş ${hws.length} ödevin hepsi "${GRID_LOOK[status].label}" olarak işaretlensin mi?`)) return;
      if (await setHomeworkChecksBulk(hws.map(h => [h.id, username]), status)) showNotice(`${stu.name}: ${hws.length} ödev "${GRID_LOOK[status].label}" olarak işaretlendi.`);
    }

    async function bulkHomeworkCheck(status, mode) {
      const h = (state.bookHomeworks || []).find(x => x.id === (document.getElementById("hwCheckSel")?.value || state.hwCheckSel));
      if (!h) return;
      const cls = document.getElementById("hwCheckClass")?.value || "";
      const aud = hwAudience(h).filter(s => (!cls || s.branch === cls) && hwCanCheckStudent(h, s));
      const users = mode === "declared"
        ? aud.filter(s => hwDone(h, s.username) && !hwStatusRow(h, s.username)?.teacher_status).map(s => s.username)
        : aud.filter(s => !hwStatusRow(h, s.username)?.teacher_status).map(s => s.username);
      if (!users.length) return showNotice("Bu kurala uyan öğrenci kalmadı.");
      if (mode === "rest" && !await uiConfirm(`Kontrol edilmemiş ${users.length} öğrencinin hepsi "${TSTAT[status].label}" olarak işaretlensin mi?`)) return;
      setHomeworkCheck(h.id, users, status);
    }

    /** Birden çok (ödev, öğrenci) çiftini tek seferde aynı duruma getirir: tek upsert, tek çizim. */
    async function setHomeworkChecksBulk(pairs, status) {
      if (!currentUser || currentUser.role !== "teacher" || !pairs.length) return true;
      const now = new Date().toISOString();
      state.homeworkStatus = state.homeworkStatus || [];
      const rows = pairs.map(([hid, u]) => {
        const st = state.homeworkStatus.find(x => x.homework_id === hid && x.student_username === u);
        return { homework_id: hid, student_username: u, done: Boolean(st?.done), done_at: st?.done_at || now, parent_checked: Boolean(st?.parent_checked), parent_checked_at: st?.parent_checked_at || null,
          teacher_status: status === "" ? null : status, teacher_note: st?.teacher_note || "", checked_by: currentUser.name || currentUser.username, checked_at: now };
      });
      if (usingCloudData()) {
        if (navigator.onLine === false) { alert("İnternet yokken kontrol kaydedilemiyor."); return false; }
        const { error } = await supaClient.from("homework_status").upsert(rows, { onConflict: "homework_id,student_username" });
        if (error) { alert("Kaydedilemedi: " + error.message); return false; }
      }
      rows.forEach(r => {
        const st = state.homeworkStatus.find(x => x.homework_id === r.homework_id && x.student_username === r.student_username);
        if (st) Object.assign(st, { teacher_status: r.teacher_status, checked_by: r.checked_by, checked_at: r.checked_at }); else state.homeworkStatus.push(r);
      });
      saveState();
      try { renderHomeworkCheck(); renderHwHeader(); } catch (_) {}
      return true;
    }
    async function setHomeworkCheck(hid, usernames, status, note) {
      if (!currentUser || currentUser.role !== "teacher") return;
      const now = new Date().toISOString();
      state.homeworkStatus = state.homeworkStatus || [];
      const rows = usernames.map(u => {
        const st = state.homeworkStatus.find(x => x.homework_id === hid && x.student_username === u);
        const newStatus = status === "" ? null : (status === null || status === undefined ? (st?.teacher_status || null) : status);
        return {
          homework_id: hid, student_username: u,
          done: Boolean(st?.done), done_at: st?.done_at || now,
          parent_checked: Boolean(st?.parent_checked), parent_checked_at: st?.parent_checked_at || null,
          teacher_status: newStatus,
          teacher_note: note !== undefined ? String(note).slice(0, 200) : (st?.teacher_note || ""),
          checked_by: currentUser.name || currentUser.username, checked_at: now
        };
      });
      if (usingCloudData()) {
        if (navigator.onLine === false) return alert("İnternet yokken kontrol kaydedilemiyor.");
        const { error } = await supaClient.from("homework_status").upsert(rows, { onConflict: "homework_id,student_username" });
        if (error) return alert("Kaydedilemedi: " + error.message);
      }
      rows.forEach(r => {
        const st = state.homeworkStatus.find(x => x.homework_id === r.homework_id && x.student_username === r.student_username);
        if (st) Object.assign(st, { teacher_status: r.teacher_status, teacher_note: r.teacher_note, checked_by: r.checked_by, checked_at: r.checked_at });
        else state.homeworkStatus.push(r);
      });
      saveState();
      renderHomeworkCheck();
      renderHwHeader();
      if (status && rows.length > 1) showNotice(`${rows.length} öğrenci "${TSTAT[status].label}" olarak işaretlendi.`);
    }

    // ---------- 📋 ÖDEV VER (adım adım) ----------
    function compatibleBooks() {
      const cls = [...hwDraft.classes];
      const trackOf = br => inferStudentTrack(state.students.find(s => s.branch === br) || { branch: br });
      const tracks = new Set(cls.map(trackOf));
      return myBooks().filter(b => {
        if (b.student_username) { const sb = state.students.find(s => s.username === b.student_username)?.branch; return (!cls.length || cls.includes(sb)) && canTeachIn(b.subject, sb); }
        if (tracks.size > 1) return false;
        if (tracks.size === 1 && !tracks.has(b.track)) return false;
        if (b.branch && cls.length && cls.some(c => c !== b.branch)) return false;
        return cls.every(c => canTeachIn(b.subject, c));
      });
    }

    function renderHomeworkForm() {
      const wrap = document.getElementById("hwFormWrap");
      if (!wrap) return;
      const books = myBooks();
      if (!books.length) {
        wrap.innerHTML = emptyStateHtml("📗", "Önce kaynak kitap ekleyin", "Ödev vermek için derslerinize ait en az bir kitap gerekli.", `<button type="button" class="link-btn" onclick="switchHwSubTab('books')">📗 Kitap ekle</button>`);
        return;
      }
      // Sınıflar: önce kendi şubelerim
      const mine = myTeachBranches();
      const allBranches = Array.from(new Set(state.students.map(s => s.branch).filter(b => b && (currentUser.superAdmin || mine.includes(b)))))
        .sort((a, b) => (mine.includes(b) - mine.includes(a)) || a.localeCompare(b, "tr"));
      if (!hwDraft.classes.size && mine.length) mine.forEach(b => allBranches.includes(b) && hwDraft.classes.add(b));
      const cBooks = compatibleBooks();
      if (!cBooks.some(b => b.id === hwDraft.bookId)) { hwDraft.bookId = cBooks[0]?.id || ""; hwDraft.units = new Set(); }
      const book = cBooks.find(b => b.id === hwDraft.bookId);
      const hws = (state.bookHomeworks || []).filter(h => h.book_id === book?.id);
      const units = bookUnits(book);
      const weakSet = new Set(book && hwDraft.classes.size ? hwClassWeakTopics(book.subject).map(w => trLow(w.topic)) : []);
      const keep = id => document.getElementById(id)?.value ?? "";
      const vals = { from: keep("hwFrom"), to: keep("hwTo"), due: keep("hwDue") || todayStr(2), note: keep("hwNote"), kc: keep("hwKeyCount"), key: keep("hwKey") };
      const studentsN = book?.student_username ? 1 : state.students.filter(s => hwDraft.classes.has(s.branch) && book && inferStudentTrack(s) === book.track).length;
      const nUnits = Math.max(1, hwDraft.units.size);
      const nHw = book?.student_username ? nUnits : nUnits * hwDraft.classes.size;
      const quick = [["Yarın", 1], ["2 gün", 2], ["3 gün", 3], ["1 hafta", 7]];
      const nextMon = (() => { const d = new Date(todayStr(0) + "T12:00:00"); const add = ((8 - d.getDay()) % 7) || 7; return todayStr(add); })();

      wrap.innerHTML = `
        <div class="hw-step"><div class="hw-step-n">1</div><div class="hw-step-body">
          <div class="hw-step-t">Sınıf seç <small>${mine.length ? "(kendi şubeleriniz önde)" : ""}</small></div>
          <div class="chip-row">${allBranches.map(br => `<button type="button" class="chip-btn ${hwDraft.classes.has(br) ? "hw-tab-on" : ""}" onclick="toggleHwClass('${escapeHtml(br)}')">${escapeHtml(br)} <small>${state.students.filter(s => s.branch === br).length}</small></button>`).join("")}</div>
        </div></div>

        <div class="hw-step"><div class="hw-step-n">2</div><div class="hw-step-body">
          <div class="hw-step-t">Kitap seç</div>
          ${cBooks.length ? `<div class="chip-row">${cBooks.map(b => `<button type="button" class="chip-btn ${b.id === hwDraft.bookId ? "hw-tab-on" : ""}" onclick="hwDraft.bookId='${escapeHtml(b.id)}'; hwDraft.units=new Set(); renderHomeworkForm();">${escapeHtml(b.subject)} • ${escapeHtml(b.title)}${b.branch || b.student_username ? ` <small>(${escapeHtml(audienceLabel(b))})</small>` : ""}</button>`).join("")}</div>`
            : `<div style="color:var(--muted); font-size:0.86rem;">Seçili sınıflara uygun kitap yok. ${hwDraft.classes.size > 1 ? "LGS ve YKS sınıflarını aynı anda seçmeyin. " : ""}<button type="button" class="link-btn" onclick="switchHwSubTab('books')">Kitap ekle</button></div>`}
        </div></div>

        ${book ? `
        <div class="hw-step"><div class="hw-step-n">3</div><div class="hw-step-body">
          <div class="hw-step-t">Ünite / konu seç <small>(birden fazla seçebilirsiniz; ✓ daha önce verilen, 🎯 sınıfın zayıf konusu)</small></div>
          ${hwWeakSuggestHtml(book, units)}
          <div class="chip-row">${units.map(u => { const n = hws.filter(x => x.unit === u.name).length; const on = hwDraft.units.has(u.name);
            return `<button type="button" class="chip-btn ${on ? "hw-tab-on" : ""}" onclick="toggleHwUnit(this.dataset.u)" data-u="${escapeHtml(u.name)}">${weakSet.has(trLow(u.name)) ? "🎯 " : ""}${escapeHtml(u.name)}${n ? ` <small style="color:var(--success);">✓${n}</small>` : ""}</button>`; }).join("") || `<span style="color:var(--muted); font-size:0.84rem;">Bu kitapta ünite yok.</span>`}</div>
          <div style="display:flex; gap:6px; margin-top:6px; max-width:480px;"><input id="hwNewUnit" placeholder="Listede yok mu? Yeni ünite/konu" onkeydown="if(event.key==='Enter'){event.preventDefault(); addCustomUnitToBook();}" /><button type="button" class="chip-btn" onclick="addCustomUnitToBook()"><img class="si" src="img/si-ekle.webp?v=4" alt="" /> Ekle</button></div>
        </div></div>

        <div class="hw-step"><div class="hw-step-n">4</div><div class="hw-step-body">
          <div class="hw-step-t">Son gün &amp; ayrıntı</div>
          <div class="chip-row">${quick.map(([l, d]) => `<button type="button" class="chip-btn ${vals.due === todayStr(d) ? "hw-tab-on" : ""}" onclick="document.getElementById('hwDue').value='${todayStr(d)}'; renderHomeworkForm();">${l}</button>`).join("")}<button type="button" class="chip-btn ${vals.due === nextMon ? "hw-tab-on" : ""}" onclick="document.getElementById('hwDue').value='${nextMon}'; renderHomeworkForm();">Pazartesi</button><input id="hwDue" type="date" value="${escapeHtml(vals.due)}" onchange="renderHomeworkForm()" style="max-width:170px;" /></div>
          ${hwLoadStripHtml(vals.due)}
          <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); align-items:end; margin-top:6px;">
            <div><label for="hwFrom">${escapeHtml(book.unit_label)} başlangıç <small style="color:var(--muted);">(isteğe bağlı)</small></label><input id="hwFrom" type="number" min="1" inputmode="numeric" value="${escapeHtml(vals.from)}" /></div>
            <div><label for="hwTo">Bitiş</label><input id="hwTo" type="number" min="1" inputmode="numeric" value="${escapeHtml(vals.to)}" /></div>
            <div style="grid-column: span 2;"><label for="hwNote">Not <small style="color:var(--muted);">(isteğe bağlı)</small></label><input id="hwNote" maxlength="300" value="${escapeHtml(vals.note)}" placeholder="Örn: Yanlışları deftere çöz" /></div>
          </div>
          <details style="margin-top:6px;" ${vals.kc || vals.key ? "open" : ""}><summary style="cursor:pointer; font-size:0.84rem;">🔑 Cevap anahtarı (isteğe bağlı — öğrenci şıkları işaretler, otomatik puanlanır)</summary>
            <div class="grid" style="grid-template-columns: 120px 1fr; align-items:end; margin-top:6px;">
              <div><label for="hwKeyCount">Soru sayısı</label><input id="hwKeyCount" type="number" min="1" max="200" value="${escapeHtml(vals.kc)}" /></div>
              <div><label for="hwKey">Anahtar</label><input id="hwKey" value="${escapeHtml(vals.key)}" placeholder="ABCDA BBCDA ..." style="font-family:ui-monospace, Menlo, monospace;" /></div>
            </div>
          </details>
        </div></div>

        <div class="hw-summary">
          <div><strong>${nHw} ödev</strong> • ${book.student_username ? escapeHtml(audienceLabel(book)) : `${hwDraft.classes.size} sınıf, ${studentsN} öğrenci`} • ${escapeHtml(book.title)} • ${hwDraft.units.size ? escapeHtml([...hwDraft.units].join(", ")) : "ünite seçilmedi"} • son gün ${escapeHtml(vals.due ? formatTurkishLongDate(vals.due) : "—")}</div>
          <button type="button" class="primary" onclick="createBookHomework()" ${(!book.student_username && !hwDraft.classes.size) ? "disabled" : ""}><img class="si" src="img/si-kopyala.webp?v=4" alt="" /> Ödevi Ver</button>
        </div>
        ${book.student_username ? "" : hwTemplatePanelHtml()}` : ""}`;
      wrap.insertAdjacentHTML("beforeend", hwTemplateListHtml());
    }

    function toggleHwClass(br) {
      hwDraft.classes.has(br) ? hwDraft.classes.delete(br) : hwDraft.classes.add(br);
      renderHomeworkForm();
    }
    function toggleHwUnit(u) {
      hwDraft.units.has(u) ? hwDraft.units.delete(u) : hwDraft.units.add(u);
      renderHomeworkForm();
    }

    async function addCustomUnitToBook() {
      const b = (state.books || []).find(x => x.id === hwDraft.bookId);
      const inp = document.getElementById("hwNewUnit");
      const name = (inp?.value || "").trim().slice(0, 80);
      if (!b || !name) return;
      if (!canTeachSubject(b.subject)) return alert("Bu kitapta değişiklik yetkiniz yok.");
      if (!bookUnits(b).some(u => u.name.toLocaleLowerCase("tr-TR") === name.toLocaleLowerCase("tr-TR"))) {
        const units = [...bookUnits(b), { name }];
        if (usingCloudData()) {
          const { error } = await supaClient.from("books").update({ units }).eq("id", b.id);
          if (error) return alert(error.message);
        }
        b.units = units;
        saveState();
      }
      hwDraft.units.add(name);
      if (inp) inp.value = "";
      renderHomeworkForm();
    }

    async function createBookHomework() {
      const book = (state.books || []).find(b => b.id === hwDraft.bookId);
      if (!book || !canTeachSubject(book.subject)) return alert("Bu kitaptan ödev verme yetkiniz yok.");
      const units = [...hwDraft.units];
      const classes = book.student_username ? [book.branch || ""] : [...hwDraft.classes];
      const from = Math.round(Number(document.getElementById("hwFrom")?.value) || 0);
      const to = Math.round(Number(document.getElementById("hwTo")?.value) || 0) || from;
      if (!from && !units.length) return alert("En az bir ünite seçin ya da test/sayfa aralığı yazın.");
      if (!book.student_username && !classes.length) return alert("En az bir sınıf seçin.");
      const notMine = book.student_username ? [] : classes.filter(c => !canTeachIn(book.subject, c));
      if (notMine.length) return alert(`${book.subject} dersine ${notMine.join(", ")} sınıfında atanmadınız. Atamayı Süper Admin yapar.`);
      if (from && to < from) return alert("Bitiş, başlangıçtan küçük olamaz.");
      if (book.total_units && to > book.total_units) return alert(`Bu kitapta ${book.total_units} ${book.unit_label} var.`);
      const range = from ? (from === to ? `${book.unit_label} ${from}` : `${book.unit_label} ${from}–${to}`) : "";
      const unitList = units.length ? units : [""];
      const due = document.getElementById("hwDue")?.value || null;
      const note = (document.getElementById("hwNote")?.value || "").trim();
      const keyCount = Math.round(Number(document.getElementById("hwKeyCount")?.value) || 0);
      const key = cleanKey(document.getElementById("hwKey")?.value || "");
      const total = unitList.length * classes.length;
      if (total > 1 && !await uiConfirm(`${unitList.length} ünite × ${classes.length} sınıf = ${total} ödev oluşturulacak. Devam edilsin mi?`)) return;
      try {
        let assignmentId = null;
        if (keyCount || key) {
          if (key.length !== keyCount) return alert(`Cevap anahtarında ${key.length} cevap var, soru sayısı ${keyCount}.`);
          if (book.track === "LGS" && /E/.test(key)) return alert("LGS testlerinde E şıkkı yok.");
          const t0 = unitList[0] ? (range ? `${unitList[0]} • ${range}` : unitList[0]) : range;
          const asg = { id: newUuid(), title: `${book.title} • ${t0}`, track: book.track, branch: classes.length === 1 ? classes[0] : "", subject: book.subject, topic: unitList[0] || "", question_count: keyCount, answer_key: key, due_date: due, active: true, created_by: currentUser.username || "" };
          if (usingCloudData()) {
            const { error } = await supaClient.from("assignments").insert(asg);
            if (error) throw new Error(error.message);
          }
          state.assignments = [{ ...asg, created_at: new Date().toISOString() }, ...(state.assignments || [])];
          assignmentId = asg.id;
        }
        const rows = [];
        unitList.forEach(u => classes.forEach(cl => rows.push({
          id: newUuid(), book_id: book.id, subject: book.subject, title: u ? (range ? `${u} • ${range}` : u) : range, unit: u, track: book.track,
          branch: book.student_username ? (book.branch || "") : cl, student_username: book.student_username || "", due_date: due, note,
          assignment_id: assignmentId, created_by: currentUser.username || ""
        })));
        if (usingCloudData()) {
          const { error } = await supaClient.from("book_homeworks").insert(rows);
          if (error) throw new Error(error.message);
        }
        const now = new Date().toISOString();
        state.bookHomeworks = [...rows.map(r => ({ ...r, created_at: now })), ...(state.bookHomeworks || [])];
        saveState();
        hwDraft.units = new Set();
        ["hwFrom", "hwTo", "hwNote", "hwKeyCount", "hwKey"].forEach(i => { const el = document.getElementById(i); if (el) el.value = ""; });
        renderHomeworkForm();
        const students = rows.reduce((a, r) => a + hwAudience(r).length, 0);
        showNotice(`✅ ${rows.length} ödev verildi → ${students} öğrenci. Telegram'a bağlı öğrencilere bildirim gitti.`);
      } catch (err) {
        alert("Ödev verilemedi: " + (err.message || ""));
      }
    }

    // ---------------------------------------------------------
    // ÖĞRENCİ HAFTALIK RAPORU (Süper Admin) — yazdır / PDF
    // ---------------------------------------------------------
    const SR_DAYS = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

    function srOpenHomeworks(stu) {
      const today = todayStr(0);
      const list = (state.bookHomeworks || []).filter(h => inAudience(stu, h));
      const rows = list.map(h => {
        const st = hwStatusRow(h, stu.username);
        const t = st?.teacher_status || null;
        const done = Boolean(st?.done);
        if (t === "complete") return null;                 // öğretmen onayladı → tamam
        if (done && !t) return null;                       // öğrenci yaptı, kontrol bekliyor → açık sayılmaz
        const due = String(h.due_date || "").slice(0, 10);
        const late = due && due < today ? daysBetween(due, today) : 0;
        const left = due && due >= today ? daysBetween(today, due) : null;
        return { h, st, t, done, late, left, book: bookOf(h) };
      }).filter(Boolean);
      // öncelik: öğretmen "yapmadı" > gecikme gün sayısı > "eksik" > teslim tarihi yakın
      const rank = r => (r.t === "missing" ? 3000 : 0) + r.late * 10 + (r.t === "partial" ? 500 : 0);
      rows.sort((a, b) => rank(b) - rank(a) || String(a.h.due_date || "9999").localeCompare(String(b.h.due_date || "9999")));
      return { rows, total: list.length };
    }

    function buildStudentWeeklyReportHtml(stu) {
      const N = Math.max(1, Math.min(180, Number(state.srDays) || 7));
      const M = Math.max(1, Math.min(20, Number(state.srExams) || 3));
      const track = inferStudentTrack(stu);
      const goal = getStudentDailyTarget(stu);
      const today = todayStr(0);
      const days = [...Array(N)].map((_, i) => todayStr(-(N - 1) + i));
      const start = days[0];
      const mine = l => l.studentId === stu.id || l.username === stu.username;
      const logs = state.logs.filter(l => mine(l) && l.date >= start && l.date <= today);
      const subjects = getDailySubjectsForTrack(track).slice();
      logs.forEach(l => Object.keys(l.counts || {}).forEach(k => { if (!subjects.includes(k) && Number(l.counts[k]) > 0) subjects.push(k); }));
      const dayVal = (d, s) => logs.filter(l => l.date === d).reduce((a, l) => a + (Number(l.counts?.[s]) || 0), 0);
      const dayTotAll = days.map(d => subjects.reduce((a, s) => a + dayVal(d, s), 0));
      const total = dayTotAll.reduce((a, b) => a + b, 0);
      const goalDays = dayTotAll.filter(x => x >= goal).length;
      const activeDays = dayTotAll.filter(x => x > 0).length;
      const openDay = typeof logActiveDate === "function" ? logActiveDate() : today;
      const missingDays = days.filter((d, i) => d < openDay && !dayTotAll[i]);
      const fmt = d => `${d.slice(8)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
      const fmtS = d => d ? `${String(d).slice(8, 10)}.${String(d).slice(5, 7)}` : "—";

      // sütunlar: 14 güne kadar gün gün, sonrası haftalık
      const cols = [];
      if (N <= 14) days.forEach(d => cols.push({ from: d, to: d, label: (() => { const dt = new Date(d + "T12:00:00"); return `${SR_DAYS[dt.getDay()]}<br><small>${d.slice(8)}.${d.slice(5, 7)}</small>`; })(), n: 1 }));
      else { for (let e = N - 1; e >= 0; e -= 7) { const s0 = Math.max(0, e - 6); cols.unshift({ from: days[s0], to: days[e], label: `${fmtS(days[s0])}<br><small>–${fmtS(days[e])}</small>`, n: e - s0 + 1 }); } }
      const cellV = (c, s) => days.filter(d => d >= c.from && d <= c.to).reduce((a, d) => a + dayVal(d, s), 0);
      const grid = subjects.map(s => cols.map(c => cellV(c, s)));
      const colTot = cols.map((_, i) => grid.reduce((a, r) => a + r[i], 0));
      const maxCell = Math.max(1, ...grid.flat());
      const heat = v => v ? `background:rgba(37,99,235,${(0.12 + 0.6 * v / maxCell).toFixed(2)}); color:${v / maxCell > 0.55 ? "#fff" : "#0f172a"}; font-weight:700;` : "color:#cbd5e1;";

      // ödevler
      const hw = srOpenHomeworks(stu);
      const lateN = hw.rows.filter(r => r.late > 0).length;
      const inWin = h => (h.due_date && h.due_date >= start && h.due_date <= today) || (String(h.created_at || "").slice(0, 10) >= start);
      const winHws = (state.bookHomeworks || []).filter(h => inAudience(stu, h) && inWin(h));
      const doneN = winHws.filter(h => hwStatusRow(h, stu.username)?.teacher_status === "complete").length;
      const declaredN = winHws.filter(h => { const r = hwStatusRow(h, stu.username); return r?.done && !r.teacher_status; }).length;
      const hwStatusChip = r => {
        if (r.t === "missing") return `<span class="sr-chip sr-red">✘ Yapmadı</span>`;
        if (r.t === "partial") return `<span class="sr-chip sr-amber">½ Eksik</span>`;
        if (r.late) return `<span class="sr-chip sr-red">${r.late} gün gecikti</span>`;
        if (r.left === 0) return `<span class="sr-chip sr-amber">Bugün teslim</span>`;
        if (r.left !== null) return `<span class="sr-chip sr-blue">${r.left} gün kaldı</span>`;
        return `<span class="sr-chip sr-gray">Tarihsiz</span>`;
      };
      const hwRows = hw.rows.map((r, i) => `<tr class="${r.late || r.t === "missing" ? "sr-row-hot" : ""}">
          <td class="sr-num">${i + 1}</td>
          <td><b>${escapeHtml(r.h.subject)}</b>${r.h.student_username ? `<div class="sr-sub">⭐ kişiye özel</div>` : ""}</td>
          <td>${escapeHtml(r.book?.title || "—")}${r.h.unit ? `<div class="sr-sub">${escapeHtml(r.h.unit)}</div>` : ""}</td>
          <td>${escapeHtml(r.h.title || "")}${r.st?.teacher_note ? `<div class="sr-sub">“${escapeHtml(r.st.teacher_note)}”</div>` : ""}</td>
          <td style="white-space:nowrap;">${r.h.created_at ? escapeHtml(fmt(String(r.h.created_at).slice(0, 10))) : "—"}</td>
          <td style="white-space:nowrap;">${r.h.due_date ? escapeHtml(fmt(r.h.due_date)) : "—"}</td>
          <td>${hwStatusChip(r)}</td>
        </tr>`).join("");

      // ders öğretmeni notları
      const notes = (state.homeworkStatus || []).filter(x => x.student_username === stu.username && String(x.teacher_note || "").trim() && (!x.checked_at || String(x.checked_at).slice(0, 10) >= start))
        .map(x => ({ x, h: (state.bookHomeworks || []).find(h => h.id === x.homework_id) })).filter(o => o.h)
        .sort((a, b) => String(b.x.checked_at || "").localeCompare(String(a.x.checked_at || "")));
      const notesBySub = {};
      notes.forEach(o => (notesBySub[o.h.subject] = notesBySub[o.h.subject] || []).push(o));

      // mentör
      const mentor = stu.mentorUsername ? (typeof teacherName === "function" ? teacherName(stu.mentorUsername) : stu.mentorUsername) : "";
      const exams = studentExamsSorted(stu).slice(0, M);
      const weak = computeTopicWeakness(stu).slice(0, 5);
      const kpi = (v, l, cls = "") => `<div class="sr-kpi ${cls}"><b>${v}</b><span>${l}</span></div>`;

      // grafik
      const maxD = Math.max(goal * (cols[0]?.n || 1), ...colTot, 1);
      const W = 640, H = 150, nC = cols.length, bw = Math.max(8, Math.min(54, (W - 40) / nC - 6)), gap = nC > 1 ? (W - 40 - nC * bw) / (nC - 1) : 0;
      const gGoal = goal * (cols[cols.length - 1]?.n || 1), gy = 120 - Math.round(gGoal / maxD * 95);
      const chart = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Soru sayısı">
        ${colTot.map((v, i) => { const h = Math.round(v / maxD * 95); const x = 20 + i * (bw + gap); const ok = v >= goal * cols[i].n; return `<rect x="${x}" y="${120 - h}" width="${bw}" height="${Math.max(h, 1)}" rx="${Math.min(7, bw / 3)}" fill="${ok ? "#16a34a" : (v ? "#3b82f6" : "#e2e8f0")}"/>${nC <= 16 ? `<text x="${x + bw / 2}" y="${115 - h}" text-anchor="middle" font-size="10" font-weight="700" fill="#334155">${v || ""}</text><text x="${x + bw / 2}" y="138" text-anchor="middle" font-size="9" fill="#64748b">${N <= 14 ? fmtS(cols[i].from) : fmtS(cols[i].from)}</text>` : ""}`; }).join("")}
        <line x1="12" x2="${W - 12}" y1="${gy}" y2="${gy}" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="5 4"/>
        <text x="${W - 14}" y="${gy - 4}" text-anchor="end" font-size="10" font-weight="700" fill="#b45309">Hedef ${gGoal}</text>
      </svg>`;
      let n = 0; const sec = t => `<h2><span class="sr-badge">${++n}</span> ${t}</h2>`;

      return `
        <div class="sr-head">
          <div class="sr-head-l">
            <img class="sr-emblem" src="img/emblem-128.webp" width="46" height="46" alt="" />
            <div>
              <div class="sr-eyebrow">Öğrenci Raporu • Son ${N} gün</div>
              <h1>${escapeHtml(stu.name)}</h1>
              <div class="sr-meta">No: ${escapeHtml(stu.studentNo || "-")} • ${escapeHtml(stu.branch || "-")} • ${escapeHtml(track)}${track === "YKS" ? " / " + escapeHtml(inferStudentFieldType(stu)) : ""}${mentor ? ` • Mentör: ${escapeHtml(mentor)}` : ""}</div>
            </div>
          </div>
          <div class="sr-head-r">
            <div>${fmt(start)} – ${fmt(today)}</div>
            <small>Hazırlayan: ${escapeHtml(currentUser?.name || "")}<br>${escapeHtml(nowTrTimestamp())}</small>
          </div>
        </div>

        <section class="sr-section sr-mentor">
          <h2>🧭 Mentör Öğretmen Notu${mentor ? ` <small>— ${escapeHtml(mentor)}</small>` : ""}</h2>
          ${stu.specialNote ? `<div class="sr-mentor-note">${escapeHtml(stu.specialNote)}</div>` : `<div class="sr-sub">Mentör notu girilmemiş.</div>`}
          ${stu.actionTask ? `<div class="sr-mentor-task"><b>Bu haftanın görevi:</b> ${escapeHtml(stu.actionTask)}${stu.actionDueDate ? ` <span class="sr-sub">(son: ${escapeHtml(fmt(String(stu.actionDueDate).slice(0, 10)))})</span>` : ""} ${stu.actionCompleted ? `<span class="sr-chip sr-blue">✔ tamamlandı</span>` : `<span class="sr-chip sr-amber">devam ediyor</span>`}</div>` : ""}
        </section>

        <div class="sr-kpis sr-kpis6">
          ${kpi(doneN, `tamamlanan ödev (${N} gün)`, doneN ? "sr-kpi-green" : "")}
          ${kpi(hw.rows.length, "tamamlanmamış ödev", hw.rows.length ? "sr-kpi-red" : "sr-kpi-green")}
          ${kpi(missingDays.length, "soru girilmeyen gün", missingDays.length ? "sr-kpi-red" : "sr-kpi-green")}
          ${kpi(total, `toplam soru (${N} gün)`)}
          ${kpi(Math.round(total / N), "günlük ortalama")}
          ${kpi(`${goalDays}/${N}`, `hedef (${goal}) tutan gün`, goalDays >= N * 0.7 ? "sr-kpi-green" : "")}
        </div>

        <section class="sr-section sr-priority">
          ${sec("Tamamlanmamış Ödevler")}
          ${hw.rows.length ? `<table class="sr-table">
            <thead><tr><th>#</th><th>Ders</th><th>Kitap / Ünite</th><th>Ödev</th><th>Veriliş</th><th>Son gün</th><th>Durum</th></tr></thead>
            <tbody>${hwRows}</tbody></table>
            <div class="sr-foot">${lateN ? `${lateN} ödevin teslim tarihi geçti. ` : ""}Son ${N} günde ${winHws.length} ödev verildi: <b>${doneN}</b> tamamlandı${declaredN ? `, ${declaredN} tanesi öğrenci "yaptım" dedi ve öğretmen kontrolünü bekliyor` : ""}.</div>`
          : `<div class="sr-ok">✔ Tamamlanmamış ödev yok${winHws.length ? ` — son ${N} günde verilen ${winHws.length} ödevin ${doneN} tanesi öğretmen onaylı tamamlandı` : ""}.</div>`}
        </section>

        <section class="sr-section">
          ${sec(`Soru Girilmeyen Günler (${missingDays.length}/${N})`)}
          ${missingDays.length ? `<div class="sr-days">${missingDays.map(d => { const dt = new Date(d + "T12:00:00"); return `<span class="sr-chip sr-red">${SR_DAYS[dt.getDay()]} ${fmtS(d)}</span>`; }).join(" ")}</div>` : `<div class="sr-ok">✔ Son ${N} günün tamamında soru kaydı girildi.</div>`}
        </section>

        <section class="sr-section">
          ${sec(`Son ${N} Günlük Soru Çizelgesi${N > 14 ? " (haftalık)" : ""}`)}
          <table class="sr-table sr-grid">
            <thead><tr><th>Ders</th>${cols.map(c => `<th>${c.label}</th>`).join("")}<th>Toplam</th></tr></thead>
            <tbody>
              ${subjects.map((s, si) => `<tr><td><b>${escapeHtml(s)}</b></td>${grid[si].map(v => `<td style="${heat(v)}">${v || "·"}</td>`).join("")}<td class="sr-tot">${grid[si].reduce((a, b) => a + b, 0)}</td></tr>`).join("")}
            </tbody>
            <tfoot><tr><td>Toplam</td>${colTot.map((v, i) => `<td class="${v >= goal * cols[i].n ? "sr-hit" : (v ? "" : "sr-zero")}">${v}</td>`).join("")}<td class="sr-tot">${total}</td></tr></tfoot>
          </table>
          <div class="sr-chart">${chart}</div>
          <div class="sr-foot">${activeDays}/${N} gün kayıt girildi. Yeşil sütunlar hedefin tutturulduğu ${N > 14 ? "haftalardır" : "günlerdir"}.</div>
        </section>

        <section class="sr-section">
          ${sec("Ders Öğretmenlerinin Notları")}
          ${notes.length ? Object.entries(notesBySub).map(([sub, list]) => `<div class="sr-tnote"><b>${escapeHtml(sub)}</b>${list.slice(0, 8).map(o => `<div class="sr-tnote-row"><span class="sr-sub">${o.x.checked_at ? fmtS(String(o.x.checked_at).slice(0, 10)) : ""} • ${escapeHtml(o.h.title || "")}${o.x.checked_by ? " • " + escapeHtml(o.x.checked_by) : ""}</span><div>“${escapeHtml(o.x.teacher_note)}”</div></div>`).join("")}</div>`).join("") : `<div class="sr-sub">Bu dönemde ders öğretmenlerinin ödev notu yok.</div>`}
        </section>

        <div class="sr-two">
          <section class="sr-section">
            ${sec(`Son ${M} Deneme`)}
            ${exams.length ? `<table class="sr-table"><thead><tr><th>Tarih</th><th>Deneme</th><th>Tür</th><th>Net</th><th>Değişim</th></tr></thead><tbody>${exams.map((e, i) => { const prev = exams.slice(i + 1).find(x => (x.examType || "") === (e.examType || "")); const d = prev ? Number(e.net) - Number(prev.net) : null; return `<tr><td>${escapeHtml(e.date || "")}</td><td>${escapeHtml(e.name || "")}</td><td>${escapeHtml(e.examType || track)}</td><td><b>${Number(e.net || 0).toFixed(2)}</b></td><td>${d === null ? "—" : `<span style="color:${d >= 0 ? "#15803d" : "#b91c1c"}; font-weight:700;">${d >= 0 ? "+" : ""}${d.toFixed(2)}</span>`}</td></tr>`; }).join("")}</tbody></table>` : `<div class="sr-sub">Kayıtlı deneme yok.</div>`}
          </section>
          <section class="sr-section">
            ${sec("Öncelikli Konu Eksikleri")}
            ${weak.length ? `<ol class="sr-list">${weak.map(w => `<li><b>${escapeHtml(w.topic)}</b> <span class="sr-sub">(${escapeHtml(w.subject)}) — ${w.wrong} yanlış</span></li>`).join("")}</ol>` : `<div class="sr-sub">Yanlış defterine konu eklenmemiş.</div>`}
          </section>
        </div>

        <section class="sr-section">
          ${sec("Ödev Karnesi")}
          ${hwReportCardHtml(stu, { print: true, noTitle: true })}
        </section>

        <section class="sr-section">
          <h2>Görüşme Notları</h2>
          <div class="sr-notes"></div>
        </section>
        <div class="report-sign"><div>Mentör / Öğretmen</div><div>Veli</div></div>`;
    }
    function srRerender() {
      const n = document.getElementById("srDaysSel"), m = document.getElementById("srExamsSel");
      if (n) state.srDays = Math.max(1, Math.min(180, Number(n.value) || 7));
      if (m) state.srExams = Math.max(1, Math.min(20, Number(m.value) || 3));
      saveState();
      const ov = document.getElementById("reportOverlay"); const stu = state.students.find(s => s.id === window._srStuId);
      const p = ov?.querySelector(".sr-page"); if (p && stu) p.innerHTML = buildStudentWeeklyReportHtml(stu);
    }

    function openStudentWeeklyReport(studentId) {
      if (!currentUser?.superAdmin) return showNotice("Öğrenci raporunu yalnızca Süper Admin alabilir.");
      const stu = state.students.find(s => s.id === studentId);
      if (!stu) return;
      document.getElementById("reportOverlay")?.remove();
      const ov = document.createElement("div");
      ov.id = "reportOverlay";
      ov.className = "report-overlay";
      ov.setAttribute("role", "dialog");
      ov.setAttribute("aria-label", "Öğrenci raporu");
      window._srStuId = studentId;
      const nd = Number(state.srDays) || 7, ne = Number(state.srExams) || 3;
      ov.innerHTML = `
        <div class="report-toolbar sr-toolbar">
          <div class="sr-ctl">
            <label>Son <input id="srDaysSel" type="number" min="1" max="180" value="${nd}" onchange="srRerender()" /> gün</label>
            <span class="sr-quick">${[7, 14, 30, 60, 90].map(d => `<button type="button" onclick="document.getElementById('srDaysSel').value=${d}; srRerender(); this.parentNode.querySelectorAll('button').forEach(b=>b.classList.remove('on')); this.classList.add('on')" class="${d === nd ? "on" : ""}">${d}</button>`).join("")}</span>
            <label>Son <select id="srExamsSel" onchange="srRerender()">${[1, 3, 5, 10].map(d => `<option value="${d}" ${d === ne ? "selected" : ""}>${d}</option>`).join("")}</select> deneme</label>
          </div>
          <button type="button" class="primary" onclick="printParentMeetingReport()"><img class="si" src="img/si-yazdir.webp?v=4" alt="" /> Yazdır / PDF</button>
          <button type="button" onclick="closeParentMeetingReport()">✕ Kapat</button>
        </div>
        <div class="report-page sr-page">${buildStudentWeeklyReportHtml(stu)}</div>`;
      document.body.appendChild(ov);
      ov.addEventListener("click", e => { if (e.target === ov) closeParentMeetingReport(); });
      if (typeof loadHomeworkFromCloud === "function" && usingCloudData()) {
        loadHomeworkFromCloud().then(() => { const p = ov.querySelector(".sr-page"); if (p && document.body.contains(ov)) p.innerHTML = buildStudentWeeklyReportHtml(stu); });
      }
    }

    // =========================================================
    // ÖDEV KOLAYLIKLARI
    // şablon • kopya • yük takvimi • konu önerisi • telafi • fotoğraf + veli onayı
    // D/Y • hazır not • kaydırarak kontrol • karne • üst üste yapmayan • şube • dışa aktar
    // =========================================================
    const HW_PHOTO_BUCKET = "homework-photos";
    const HW_NOTE_PRESETS = ["Çözümsüz soru bırakmış", "Yarım bırakmış", "Çözüm/işlem yazmamış", "Yanlışları düzeltmemiş", "Özenli, çok güzel 👏", "Kitabını getirmedi"];
    const WEEKDAYS_TR = ["", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
    const SHORT_DAYS_TR = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
    const hwPhotoCache = {};
    let hwGridLast = null;
    let hwCopySel = new Set();

    function isoDow(d) { const x = new Date(d + "T12:00:00").getDay(); return x === 0 ? 7 : x; }
    function ddmm(d) { return d ? `${d.slice(8)}.${d.slice(5, 7)}` : "—"; }
    function clampInt(v, a, b, def) { const n = Math.round(Number(v)); return Number.isFinite(n) && String(v).trim() !== "" ? Math.max(a, Math.min(b, n)) : def; }

    async function loadHomeworkFromCloud() {
      if (!usingCloudData()) return;
      try {
        const isT = currentUser?.role === "teacher";
        const [b, h, s, t, ct] = await Promise.all([
          supaClient.from("books").select("*").order("created_at", { ascending: false }).limit(500),
          supaClient.from("book_homeworks").select("*").order("created_at", { ascending: false }).limit(1500),
          supaClient.from("homework_status").select("*").limit(20000),
          isT ? supaClient.from("hw_templates").select("*").order("created_at", { ascending: false }).limit(500) : Promise.resolve({ data: null, error: null }),
          supaClient.from("class_teachers").select("*").limit(3000)
        ]);
        cloudResultsFail("ödevler", b, h, s, ct);
        if (!b.error) state.books = b.data || [];
        if (!h.error) state.bookHomeworks = h.data || [];
        if (!s.error) state.homeworkStatus = s.data || [];
        if (isT && !t.error && t.data) state.hwTemplates = t.data;
        await loadTopicExtras();
        if (!ct.error && ct.data) { state.classTeachers = ct.data; syncLocalTeacherSummary(); if (currentUser?.superAdmin) renderBranchTeacherAdmin(); }
        saveState();
      } catch (err) { cloudLoadFail("ödevler", err); }
    }

    // ---------- 1) Haftalık şablon ----------
    function hwRangeFromInputs(book) {
      const from = Math.round(Number(document.getElementById("hwFrom")?.value) || 0);
      const to = Math.round(Number(document.getElementById("hwTo")?.value) || 0) || from;
      return from ? (from === to ? `${book.unit_label} ${from}` : `${book.unit_label} ${from}–${to}`) : "";
    }

    function hwTemplatePanelHtml() {
      const due = document.getElementById("hwDue")?.value || todayStr(2);
      const dd = clampInt((new Date(due + "T12:00:00") - new Date(todayStr(0) + "T12:00:00")) / 864e5, 1, 30, 7);
      const wd = isoDow(todayStr(0));
      return `<details class="hw-tpl" ${state.hwTplOpen ? "open" : ""} ontoggle="state.hwTplOpen=this.open">
        <summary>🔁 Her hafta otomatik tekrarla <small>(şablon)</small></summary>
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); align-items:end; margin-top:6px;">
          <div><label for="hwTplDay">Her hafta</label><select id="hwTplDay">${WEEKDAYS_TR.slice(1).map((n, i) => `<option value="${i + 1}" ${i + 1 === wd ? "selected" : ""}>${n}</option>`).join("")}</select></div>
          <div><label for="hwTplDue">Süre (gün)</label><input id="hwTplDue" type="number" min="1" max="30" value="${dd}" /></div>
          <div><label style="display:flex; gap:6px; align-items:center; margin:0;"><input type="checkbox" id="hwTplNow" checked style="width:auto; min-height:0;" /> Bu haftanınkini şimdi de ver</label></div>
          <div><button type="button" class="primary" onclick="saveHwTemplates()">🔁 Şablonu kaydet</button></div>
        </div>
        <small style="color:var(--muted); display:block; margin-top:4px;">Seçili her sınıf × ünite için bir şablon oluşur. Ödev her hafta seçtiğiniz gün sabah 06:05'te kendiliğinden verilir ve öğrencilere bildirim gider.</small>
      </details>`;
    }

    async function saveHwTemplates() {
      const book = (state.books || []).find(b => b.id === hwDraft.bookId);
      if (!book || !canTeachSubject(book.subject)) return alert("Bu kitaptan ödev verme yetkiniz yok.");
      if (book.student_username) return alert("Kişiye özel kitaplar için şablon kullanılamaz.");
      const classes = [...hwDraft.classes];
      if (!classes.length) return alert("En az bir sınıf seçin.");
      const notMine = classes.filter(c => !canTeachIn(book.subject, c));
      if (notMine.length) return alert(`${book.subject} dersine ${notMine.join(", ")} sınıfında atanmadınız.`);
      const units = [...hwDraft.units];
      const range = hwRangeFromInputs(book);
      if (!units.length && !range) return alert("En az bir ünite seçin ya da test/sayfa aralığı yazın.");
      const weekday = clampInt(document.getElementById("hwTplDay")?.value, 1, 7, isoDow(todayStr(0)));
      const due_days = clampInt(document.getElementById("hwTplDue")?.value, 1, 30, 7);
      const now = Boolean(document.getElementById("hwTplNow")?.checked);
      const note = (document.getElementById("hwNote")?.value || "").trim();
      const today = todayStr(0);
      const rows = [];
      (units.length ? units : [""]).forEach(u => classes.forEach(cl => rows.push({
        id: newUuid(), created_by: currentUser.username || "", subject: book.subject, book_id: book.id, unit: u,
        title: u ? (range ? `${u} • ${range}` : u) : range, track: book.track, branch: cl, weekday, due_days, note, active: true,
        last_run: now && weekday === isoDow(today) ? today : null
      })));
      if (!await uiConfirm(`${rows.length} şablon kaydedilecek.\nHer ${WEEKDAYS_TR[weekday]} verilecek, süre ${due_days} gün.${now ? "\nBu haftanın ödevi de şimdi verilecek." : ""}`)) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("hw_templates").insert(rows);
        if (error) return alert("Şablon kaydedilemedi: " + error.message);
      }
      state.hwTemplates = [...rows.map(r => ({ ...r, created_at: new Date().toISOString() })), ...(state.hwTemplates || [])];
      saveState();
      if (now) {
        const dueEl = document.getElementById("hwDue");
        if (dueEl && !dueEl.value) dueEl.value = todayStr(due_days);
        await createBookHomework();
      } else renderHomeworkForm();
      showNotice(`🔁 ${rows.length} şablon kaydedildi. Her ${WEEKDAYS_TR[weekday]} otomatik verilecek.`);
    }

    function hwTemplateListHtml() {
      const mine = (state.hwTemplates || []).filter(t => currentUser.superAdmin || t.created_by === currentUser.username)
        .sort((a, b) => a.weekday - b.weekday || String(a.branch).localeCompare(String(b.branch)));
      if (!mine.length) return "";
      return `<div class="hw-tpl-list">
        <div class="hw-step-t" style="margin-bottom:6px;">🔁 Tekrarlanan ödevlerim <small>(${mine.length})</small></div>
        ${mine.map(t => { const b = (state.books || []).find(x => x.id === t.book_id);
          return `<div class="hw-tpl-row ${t.active ? "" : "off"}">
            <span><b>${escapeHtml(WEEKDAYS_TR[t.weekday])}</b> • ${escapeHtml(t.branch || t.track)} • ${escapeHtml(t.subject)} • ${escapeHtml(b?.title || "")} • ${escapeHtml(t.title)} <small style="color:var(--muted);">(${t.due_days} gün süre${t.last_run ? ", son: " + ddmm(t.last_run) : ""})</small></span>
            <span style="display:flex; gap:6px;">
              <button type="button" class="chip-btn" onclick="toggleHwTemplate('${escapeHtml(t.id)}')">${t.active ? "⏸ Durdur" : "▶ Devam"}</button>
              <button type="button" class="chip-btn" onclick="deleteHwTemplate('${escapeHtml(t.id)}')">Sil</button>
            </span>
          </div>`; }).join("")}
      </div>`;
    }

    async function toggleHwTemplate(id) {
      const t = (state.hwTemplates || []).find(x => x.id === id);
      if (!t) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("hw_templates").update({ active: !t.active }).eq("id", id);
        if (error) return alert(error.message);
      }
      t.active = !t.active;
      saveState();
      renderHomeworkForm();
    }

    async function deleteHwTemplate(id) {
      if (!await uiConfirm("Bu tekrarlanan ödev şablonu silinsin mi? (Daha önce verilmiş ödevler silinmez.)")) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("hw_templates").delete().eq("id", id);
        if (error) return alert(error.message);
      }
      state.hwTemplates = (state.hwTemplates || []).filter(x => x.id !== id);
      saveState();
      renderHomeworkForm();
    }

    // ---------- 2) Ödevi başka şubeye kopyala ----------
    function openHwCopy(hid) {
      const h = (state.bookHomeworks || []).find(x => x.id === hid);
      if (!h || !canTeachSubject(h.subject)) return;
      hwCopySel = new Set();
      const brs = Array.from(new Set(state.students.filter(s => inferStudentTrack(s) === h.track).map(s => s.branch).filter(Boolean)))
        .filter(b => b !== h.branch && canTeachIn(h.subject, b)).sort((a, b) => (myTeachBranches().includes(b) - myTeachBranches().includes(a)) || a.localeCompare(b, "tr"));
      hwDialog(`📄 Ödevi kopyala`, `
        <div style="font-size:0.88rem; margin-bottom:8px;"><b>${escapeHtml(h.subject)}</b> • ${escapeHtml(bookOf(h)?.title || "")} • ${escapeHtml(h.title)} <small style="color:var(--muted);">(${escapeHtml(audienceLabel(h))})</small></div>
        <div class="hw-step-t">Hangi şubelere?</div>
        <div class="chip-row" id="hwCopyChips">${brs.map(b => `<button type="button" class="chip-btn" data-br="${escapeHtml(b)}" onclick="this.classList.toggle('hw-tab-on'); hwCopySel.has(this.dataset.br) ? hwCopySel.delete(this.dataset.br) : hwCopySel.add(this.dataset.br);">${escapeHtml(b)}</button>`).join("") || `<span style="color:var(--muted);">Aynı kademede başka şube yok.</span>`}</div>
        <div style="margin-top:10px; max-width:220px;"><label for="hwCopyDue">Son gün</label><input id="hwCopyDue" type="date" value="${escapeHtml(h.due_date && h.due_date >= todayStr(0) ? h.due_date : todayStr(2))}" /></div>
        <div class="row-actions"><button type="button" class="primary" onclick="doHwCopy('${escapeHtml(h.id)}')">📄 Kopyala</button><button type="button" onclick="closeHwDialog()">Vazgeç</button></div>`);
    }

    async function doHwCopy(hid) {
      const h = (state.bookHomeworks || []).find(x => x.id === hid);
      if (!h) return;
      const brs = [...hwCopySel];
      if (!brs.length) return alert("En az bir şube seçin.");
      const due = document.getElementById("hwCopyDue")?.value || null;
      const rows = brs.map(br => ({ id: newUuid(), book_id: h.book_id, subject: h.subject, title: h.title, unit: h.unit || "", track: h.track, branch: br, student_username: "", due_date: due, note: h.note || "", assignment_id: h.assignment_id || null, created_by: currentUser.username || "" }));
      if (usingCloudData()) {
        const { error } = await supaClient.from("book_homeworks").insert(rows);
        if (error) return alert("Kopyalanamadı: " + error.message);
      }
      const now = new Date().toISOString();
      state.bookHomeworks = [...rows.map(r => ({ ...r, created_at: now })), ...(state.bookHomeworks || [])];
      saveState();
      closeHwDialog();
      renderTeacherHomework();
      showNotice(`📄 Ödev ${brs.join(", ")} şubelerine kopyalandı (son gün ${ddmm(due)}).`);
    }

    const SI_MAP = {"🖨️":"yazdir","🖨":"yazdir","🔍":"ara","🔎":"ara","💾":"kaydet","🗑️":"sil","🗑":"sil","🔄":"yenile","📥":"indir","⬇️":"indir","⬇":"indir","📤":"paylas","✏️":"duzenle","✏":"duzenle","➕":"ekle","✅":"onay","❌":"red","⚠️":"uyari","⚠":"uyari","🔔":"bildirim","💬":"mesaj","📎":"ek","🔗":"baglanti","⚙️":"ayar","⚙":"ayar","📅":"takvim","🗓️":"takvim","🗓":"takvim","⭐":"yildiz","🏆":"kupa","🔥":"seri","ℹ️":"bilgi","🔒":"kilit","🔓":"acik-kilit","🔐":"kilit","⏰":"bekliyor","⏳":"bekliyor","👁️":"goster","👁":"goster","📈":"yukselis","📉":"dusus","📦":"arsiv","📋":"kopyala","❗":"dikkat","❓":"bilgi","📍":"konum","🙈":"gizle","🟢":"cevrimici"};
    function si(name, cls = "") { return `<img class="si ${cls}" src="img/si-${name}.webp?v=4" alt="" />`; }
    function siFor(emoji) { const k = String(emoji || "").replace(/\uFE0F/g, ""); const n = SI_MAP[emoji] || SI_MAP[k]; return n ? si(n) : null; }
    const DLG_EMOJI_RE = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u200D(?:\p{Extended_Pictographic})|\p{Emoji_Modifier})*)\s*/u;
    function dlgIconize(title) {
      const t = String(title || "");
      const m = t.match(DLG_EMOJI_RE);
      return m ? `<span class="dlg-ico" aria-hidden="true">${siFor(m[1]) || m[1]}</span>${t.slice(m[0].length)}` : t;
    }
    const MODAL_ICONS = { studentDetailModal: "🎓", credentialsModal: "🔑", top3Modal: "🏆", studentLoginNoteModal: "📝", dailyEntryModal: "✍️" };
    function animateModalIcon(modal) {
      const h = modal.querySelector(".modal-card h2, .modal-card h3, .modal-card strong");
      if (!h) return;
      let ico = h.querySelector(".dlg-ico");
      if (!ico) {
        const fc = h.firstChild;
        const txt = fc && fc.nodeType === 3 ? fc.nodeValue : "";
        const m = txt.match(DLG_EMOJI_RE);
        ico = document.createElement("span"); ico.className = "dlg-ico"; ico.setAttribute("aria-hidden", "true");
        if (m) { ico.textContent = m[1]; fc.nodeValue = txt.slice(m[0].length); }
        else if (MODAL_ICONS[modal.id]) ico.textContent = MODAL_ICONS[modal.id];
        else return;
        h.insertBefore(ico, h.firstChild);
      }
      ico.classList.remove("dlg-ico-in"); void ico.offsetWidth; ico.classList.add("dlg-ico-in");
    }
    if (typeof MutationObserver !== "undefined") {
      new MutationObserver(list => list.forEach(m => { const el = m.target; if (el.classList?.contains("modal-backdrop") && !el.classList.contains("hidden") && String(m.oldValue || "").includes("hidden")) animateModalIcon(el); }))
        .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
    }
    function hwDialog(title, inner, opts = {}) {
      closeHwDialog(true);
      const ov = document.createElement("div");
      ov.id = "hwDialog";
      ov.className = "hw-dlg-ov";
      ov.setAttribute("role", "dialog");
      ov.setAttribute("aria-label", title);
      ov.innerHTML = `<div class="hw-dlg"><div class="hw-dlg-head"><strong>${dlgIconize(title)}</strong><button type="button" class="chip-btn" onclick="closeHwDialog()" aria-label="Kapat">✕</button></div>${inner}</div>`;
      if (opts.locked) { ov.dataset.locked = "1"; ov.querySelector(".hw-dlg-head button")?.remove(); }
      else ov.addEventListener("click", e => { if (e.target === ov) closeHwDialog(); });
      document.body.appendChild(ov);
      const box = ov.querySelector(".hw-dlg"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", title); box.tabIndex = -1;
      ov._release = uiTrapFocus(box, null);
      setTimeout(() => { const f = box.querySelector('input:not([type="hidden"]):not([disabled]),textarea,select,button.primary') || box; try { f.focus({ preventScroll: true }); } catch (_) {} }, 30);
      return ov;
    }
    function closeHwDialog(force = false) {
      const d = document.getElementById("hwDialog");
      if (!d) return;
      if (d.dataset.locked && !force) return;
      d._release?.(); d.remove();
    }
    document.addEventListener("keydown", e => { if (e.key === "Escape") { const d = document.getElementById("hwDialog"); if (d && !d.dataset.locked) closeHwDialog(); } });

    // ---------- 3) Teslim günü yük takvimi ----------
    function hwDayLoad(d, classes) {
      return (state.bookHomeworks || []).filter(h => h.due_date === d && !h.student_username
        && (h.branch ? classes.includes(h.branch) : state.students.some(s => classes.includes(s.branch) && inferStudentTrack(s) === h.track))).length;
    }

    function hwLoadStripHtml(due) {
      const cls = [...hwDraft.classes];
      if (!cls.length) return "";
      const days = [...Array(10)].map((_, i) => todayStr(i + 1));
      const n = hwDayLoad(due, cls);
      return `<div class="hw-load">
        <div class="hw-load-t">📅 Seçili sınıfların ödev yükü <small>(o gün teslim edilecek ödev sayısı, tüm dersler)</small></div>
        <div class="hw-load-days">${days.map(d => { const k = hwDayLoad(d, cls); const dw = new Date(d + "T12:00:00").getDay();
          return `<button type="button" class="hw-load-day lv${Math.min(3, k)} ${d === due ? "on" : ""} ${dw === 0 || dw === 6 ? "we" : ""}" onclick="document.getElementById('hwDue').value='${d}'; renderHomeworkForm();" title="${escapeHtml(formatTurkishLongDate(d))}: ${k} ödev"><span>${SHORT_DAYS_TR[dw]} ${d.slice(8)}</span><b>${k}</b></button>`; }).join("")}</div>
        ${due && n >= 3 ? `<div class="hw-load-warn">⚠️ ${escapeHtml(formatTurkishLongDate(due))} tarihinde seçili sınıflara zaten ${n} ödev var. Daha boş bir gün seçmeyi düşünebilirsiniz.</div>` : ""}
      </div>`;
    }

    // ---------- 4) Sınıfın zayıf konularına göre öneri ----------
    function hwClassWeakTopics(subject) {
      const studs = state.students.filter(s => hwDraft.classes.has(s.branch));
      const agg = {};
      studs.forEach(s => (computeTopicWeakness(s) || []).filter(w => w.subject === subject).forEach(w => {
        const o = (agg[w.topic] = agg[w.topic] || { topic: w.topic, students: 0, wrong: 0 });
        o.students++; o.wrong += Number(w.wrong) || 0;
      }));
      return Object.values(agg).sort((a, b) => b.students - a.students || b.wrong - a.wrong).slice(0, 6);
    }
    function trLow(x) { return String(x || "").toLocaleLowerCase("tr-TR").trim(); }

    function hwWeakSuggestHtml(book, units) {
      const weak = hwClassWeakTopics(book.subject);
      if (!weak.length) return "";
      return `<div class="hw-suggest">🎯 <b>Sınıfın zayıf konuları:</b> ${weak.map(w => {
        const u = units.find(x => trLow(x.name) === trLow(w.topic));
        const on = u && hwDraft.units.has(u.name);
        return `<button type="button" class="chip-btn ${on ? "hw-tab-on" : ""}" data-t="${escapeHtml(w.topic)}" onclick="pickWeakTopic(this.dataset.t)">${escapeHtml(w.topic)} <small>${w.students} öğr.</small></button>`;
      }).join("")}</div>`;
    }

    function pickWeakTopic(topic) {
      const b = (state.books || []).find(x => x.id === hwDraft.bookId);
      if (!b) return;
      const u = bookUnits(b).find(x => trLow(x.name) === trLow(topic));
      if (u) return toggleHwUnit(u.name);
      const inp = document.getElementById("hwNewUnit");
      if (inp) { inp.value = topic; addCustomUnitToBook(); }
    }

    // ---------- 5) Telafi ödevi ----------
    async function giveMakeupHomework(hid, onlyClass) {
      const h = (state.bookHomeworks || []).find(x => x.id === hid);
      if (!h) return;
      if (!canTeachSubject(h.subject)) return alert("Telafi ödevini yalnızca dersin öğretmeni verebilir.");
      const studs = hwAudience(h).filter(s => (!onlyClass || s.branch === onlyClass) && canTeachIn(h.subject, s.branch) && ["partial", "missing"].includes(hwStatusRow(h, s.username)?.teacher_status));
      if (!studs.length) return showNotice("Telafi verilecek (Eksik / Yapmadı işaretli) öğrenci yok.");
      const ans = await uiPrompt(`${studs.length} öğrenciye "${h.title}" için kişiye özel telafi ödevi verilecek:\n${studs.map(s => "• " + s.name).join("\n")}\n\nKaç gün süre verilsin?`, "2");
      if (ans === null) return;
      const days = clampInt(ans, 1, 30, 2);
      const base = String(h.title).replace(/^Telafi:\s*/, "");
      const rows = studs.map(s => ({ id: newUuid(), book_id: h.book_id, subject: h.subject, title: `Telafi: ${base}`, unit: h.unit || "", track: h.track, branch: s.branch || "", student_username: s.username, due_date: todayStr(days), note: "Telafi ödevi" + (h.note ? " • " + h.note : ""), assignment_id: null, created_by: currentUser.username || "" }));
      if (usingCloudData()) {
        const { error } = await supaClient.from("book_homeworks").insert(rows);
        if (error) return alert("Telafi verilemedi: " + error.message);
      }
      const now = new Date().toISOString();
      state.bookHomeworks = [...rows.map(r => ({ ...r, created_at: now })), ...(state.bookHomeworks || [])];
      saveState();
      renderTeacherHomework();
      showNotice(`🔁 ${rows.length} öğrenciye telafi ödevi verildi (son gün ${ddmm(todayStr(days))}).`);
    }

    // ---------- 6) Ödev fotoğrafı ----------
    async function getHwPhotoUrl(path) {
      if (!path) return "";
      if (path.startsWith("data:")) return path;
      if (!useCloudPhotos()) return "";
      const c = hwPhotoCache[path];
      if (c && c.exp > Date.now()) return c.url;
      const { data, error } = await supaClient.storage.from(HW_PHOTO_BUCKET).createSignedUrl(path, 3600);
      if (error || !data?.signedUrl) return "";
      hwPhotoCache[path] = { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 }; capCache(hwPhotoCache);
      return data.signedUrl;
    }

    function hwPhotoThumb(st, cls = "") {
      if (!st?.photo_path) return "";
      return `<img class="hw-thumb ${cls}" alt="Ödev fotoğrafı" data-hw-photo="${escapeHtml(st.photo_path)}" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" onclick="event.stopPropagation(); openHwPhoto(this.dataset.hwPhoto)" />`;
    }

    async function hydrateHwThumbs(root) {
      try { kbHydrateTP(root); } catch (_) {}
      for (const img of (root || document).querySelectorAll("img[data-hw-photo]")) {
        if (img.dataset.done) continue;
        img.dataset.done = "1";
        const url = await getHwPhotoUrl(img.dataset.hwPhoto);
        if (url) img.src = url; else img.alt = "Fotoğraf açılamadı";
      }
    }

    async function openHwPhoto(path) {
      const url = await getHwPhotoUrl(path);
      if (!url) return showNotice("Fotoğraf açılamadı.");
      const ov = hwDialog("📷 Ödev fotoğrafı", `<img src="${escapeHtml(url)}" alt="Ödev fotoğrafı" style="width:100%; max-height:75vh; object-fit:contain; border-radius:10px; background:#000;" />`);
      ov.querySelector(".hw-dlg").style.maxWidth = "860px";
    }

    function pickHwPhoto(hid) {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.accept = "image/*";
      inp.setAttribute("capture", "environment");
      inp.onchange = () => { if (inp.files && inp.files[0]) uploadHwPhoto(hid, inp.files[0]); };
      inp.click();
    }

    async function uploadHwPhoto(hid, file) {
      if (!currentUser || currentUser.role !== "student") return;
      { const hh = (state.bookHomeworks || []).find(x => x.id === hid); if (hh && hwLocked(hh)) return alert(`⏰ Bu ödevin son giriş süresi doldu (${hwDeadlineText(hh)}).`); }
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      state.homeworkStatus = state.homeworkStatus || [];
      const st = state.homeworkStatus.find(x => x.homework_id === hid && x.student_username === stu.username);
      if (!photoConsentOk(stu.username)) return maybeAskConsent(true);
      try {
        let path;
        if (usingCloudData() && useCloudPhotos()) {
          if (navigator.onLine === false) return alert("İnternet yokken fotoğraf yüklenemiyor.");
          showNotice("📷 Fotoğraf yükleniyor…");
          const { blob } = await compressImageFile(file, 1400, 0.72);
          path = `${stu.username}/${hid}_${Date.now()}.jpg`;
          const { error } = await supaClient.storage.from(HW_PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
          if (error) throw new Error(error.message);
          if (st?.photo_path && !st.photo_path.startsWith("data:")) supaClient.storage.from(HW_PHOTO_BUCKET).remove([st.photo_path]).catch(() => {});
        } else {
          const { dataUrl } = await compressImageFile(file, 720, 0.6);
          path = dataUrl;
        }
        const row = { homework_id: hid, student_username: stu.username, done: true, done_at: st?.done ? (st.done_at || new Date().toISOString()) : new Date().toISOString(), photo_path: path };
        if (usingCloudData()) {
          const { error } = await supaClient.from("homework_status").upsert(row, { onConflict: "homework_id,student_username" });
          if (error) throw new Error(error.message);
        }
        if (st) Object.assign(st, row); else state.homeworkStatus.push({ ...row, parent_checked: false });
        saveState();
        renderStudentHomework();
        showNotice("📷 Fotoğraf eklendi, ödev \"yaptım\" olarak işaretlendi. Velin ve öğretmenin görebilir.");
      } catch (err) {
        alert("Fotoğraf yüklenemedi: " + (err.message || ""));
      }
    }

    async function removeHwPhoto(hid) {
      const stu = state.students.find(s => s.id === currentUser?.id);
      const st = (state.homeworkStatus || []).find(x => x.homework_id === hid && x.student_username === stu?.username);
      if (!st?.photo_path || !await uiConfirm("Fotoğraf kaldırılsın mı?")) return;
      if (usingCloudData()) {
        const { error } = await supaClient.from("homework_status").update({ photo_path: null }).eq("homework_id", hid).eq("student_username", stu.username);
        if (error) return alert(error.message);
        if (!st.photo_path.startsWith("data:")) supaClient.storage.from(HW_PHOTO_BUCKET).remove([st.photo_path]).catch(() => {});
      }
      st.photo_path = null;
      saveState();
      renderStudentHomework();
    }

    // ---------- 7) Doğru / yanlış / boş ----------
    function hwScoreText(st) {
      if (!st || [st.correct_n, st.wrong_n, st.blank_n].every(v => v === null || v === undefined)) return "";
      return `${Number(st.correct_n) || 0}D ${Number(st.wrong_n) || 0}Y ${Number(st.blank_n) || 0}B`;
    }

    function hwScoreStats(h, studs) {
      let c = 0, all = 0, n = 0;
      studs.forEach(s => { const st = hwStatusRow(h, s.username); if (!hwScoreText(st)) return; n++; c += Number(st.correct_n) || 0; all += (Number(st.correct_n) || 0) + (Number(st.wrong_n) || 0) + (Number(st.blank_n) || 0); });
      return { n, pct: all ? Math.round(c / all * 100) : null, avgC: n ? (c / n) : 0 };
    }

    async function saveHwScore(hid) {
      if (!currentUser || currentUser.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const g = k => { const v = document.getElementById(`hw${k}_${hid}`)?.value; return v === "" || v === undefined ? null : clampInt(v, 0, 999, null); };
      const vals = { correct_n: g("C"), wrong_n: g("W"), blank_n: g("B") };
      if (Object.values(vals).every(v => v === null)) return alert("Doğru, yanlış ya da boş sayısından en az birini yazın.");
      state.homeworkStatus = state.homeworkStatus || [];
      const st = state.homeworkStatus.find(x => x.homework_id === hid && x.student_username === stu.username);
      const row = { homework_id: hid, student_username: stu.username, done: true, done_at: st?.done ? (st.done_at || new Date().toISOString()) : new Date().toISOString(), ...vals };
      if (usingCloudData()) {
        if (navigator.onLine === false) return alert("İnternet yokken kaydedilemiyor.");
        const { error } = await supaClient.from("homework_status").upsert(row, { onConflict: "homework_id,student_username" });
        if (error) return alert(error.message);
      }
      if (st) Object.assign(st, row); else state.homeworkStatus.push({ ...row, parent_checked: false });
      saveState();
      renderStudentHomework();
      showNotice(`Sonuç kaydedildi: ${hwScoreText(row)} ✅`);
    }

    // ---------- 8) Hazır not ----------
    function hwPresetSelectHtml(hid, u) {
      return `<select class="hw-note-preset" aria-label="Hazır not" onchange="if(this.value){ setHomeworkCheck('${escapeHtml(hid)}', ['${escapeHtml(u)}'], null, this.value); }"><option value="">＋ Hazır not</option>${HW_NOTE_PRESETS.map(p => `<option>${escapeHtml(p)}</option>`).join("")}</select>`;
    }

    // ---------- 10) Telefonda kaydırarak kontrol ----------
    function bindHwSwipe(root, hid) {
      root.querySelectorAll(".hw-stu-row[data-u]").forEach(row => {
        let x0 = null, y0 = 0, dx = 0, horiz = false;
        row.addEventListener("touchstart", e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; horiz = false; row.style.transition = "none"; }, { passive: true });
        row.addEventListener("touchmove", e => {
          if (x0 === null) return;
          const t = e.touches[0];
          const mx = t.clientX - x0, my = t.clientY - y0;
          if (!horiz && Math.abs(mx) > 12 && Math.abs(mx) > Math.abs(my) * 1.4) horiz = true;
          if (!horiz) return;
          dx = mx;
          row.style.transform = `translateX(${Math.max(-110, Math.min(110, dx))}px)`;
          row.classList.toggle("sw-r", dx > 60);
          row.classList.toggle("sw-l", dx < -60);
        }, { passive: true });
        const end = () => {
          row.style.transition = ""; row.style.transform = ""; row.classList.remove("sw-r", "sw-l");
          if (horiz && dx > 80) setHomeworkCheck(hid, [row.dataset.u], "complete");
          else if (horiz && dx < -80) setHomeworkCheck(hid, [row.dataset.u], "missing");
          x0 = null; dx = 0; horiz = false;
        };
        row.addEventListener("touchend", end);
        row.addEventListener("touchcancel", end);
      });
    }

    // ---------- 11) Ödev karnesi ----------
    function hwReportCard(stu) {
      const today = todayStr(0);
      const list = myHomeworks(stu).filter(h => !h.due_date || h.due_date <= today);
      const mk = () => ({ given: 0, complete: 0, partial: 0, missing: 0, declared: 0, open: 0 });
      const bySub = {}, total = mk();
      list.forEach(h => {
        const st = hwStatusRow(h, stu.username);
        const k = st?.teacher_status || (st?.done ? "declared" : "open");
        const o = (bySub[h.subject] = bySub[h.subject] || mk());
        o.given++; o[k]++; total.given++; total[k]++;
      });
      const weeks = [3, 2, 1, 0].map(w => {
        const end = todayStr(-7 * w), start = todayStr(-7 * w - 6);
        const ws = list.filter(h => h.due_date && h.due_date >= start && h.due_date <= end);
        const o = mk();
        ws.forEach(h => { const st = hwStatusRow(h, stu.username); o.given++; o[st?.teacher_status || (st?.done ? "declared" : "open")]++; });
        return { label: ddmm(start), ...o };
      });
      return { bySub, total, weeks };
    }
    function hwRate(o) { return o.given ? Math.round((o.complete + o.declared + o.partial * 0.5) / o.given * 100) : null; }

    function hwReportCardHtml(stu, opts = {}) {
      const r = hwReportCard(stu);
      if (!r.total.given) return opts.print ? `<div class="sr-sub">Son günü gelmiş ödev yok.</div>` : "";
      const bar = p => p === null ? "—" : `<div class="hw-rc-bar"><span style="width:${p}%; background:${p >= 80 ? "#16a34a" : (p >= 50 ? "#f59e0b" : "#dc2626")};"></span></div><b>%${p}</b>`;
      const row = (name, o, strong) => `<tr${strong ? ' class="hw-rc-tot"' : ""}><td>${strong ? "<b>" + name + "</b>" : escapeHtml(name)}</td><td>${o.given}</td><td>${o.complete}</td><td>${o.partial}</td><td>${o.missing}</td><td>${o.declared}</td><td>${o.open}</td><td class="hw-rc-rate">${bar(hwRate(o))}</td></tr>`;
      return `<div class="hw-rc ${opts.print ? "print" : ""}">
        ${opts.noTitle ? "" : `<div class="hw-rc-title">📒 Ödev Karnesi <small>(son günü gelmiş ${r.total.given} ödev)</small></div>`}
        <div class="table-wrap"><table class="hw-rc-table">
          <thead><tr><th>Ders</th><th>Verilen</th><th>✔ Tam</th><th>½ Eksik</th><th>✘ Yapmadı</th><th>Kontrol bekliyor</th><th>İşaretsiz</th><th>Yapma oranı</th></tr></thead>
          <tbody>${Object.entries(r.bySub).sort((a, b) => a[0].localeCompare(b[0], "tr")).map(([k, o]) => row(k, o)).join("")}${Object.keys(r.bySub).length > 1 ? row("Toplam", r.total, true) : ""}</tbody>
        </table></div>
        <div class="hw-rc-weeks">${r.weeks.map(w => { const p = hwRate(w); return `<span class="hw-rc-wk ${p === null ? "" : (p >= 80 ? "ok" : (p >= 50 ? "mid" : "bad"))}">${w.label} haftası: <b>${p === null ? "—" : "%" + p}</b></span>`; }).join("")}</div>
      </div>`;
    }

    // ---------- 12) Üst üste ödev yapmayanlar ----------
    function hwFailStreak(stu) {
      const today = todayStr(0);
      const due = myHomeworks(stu).filter(h => h.due_date && h.due_date < today)
        .sort((a, b) => String(b.due_date).localeCompare(String(a.due_date)) || String(b.created_at || "").localeCompare(String(a.created_at || "")));
      const items = [];
      for (const h of due) {
        const st = hwStatusRow(h, stu.username);
        const failed = st?.teacher_status === "missing" || (!st?.teacher_status && !st?.done);
        if (!failed) break;
        items.push(h);
      }
      return { n: items.length, items };
    }

    function hwVisibleStudents() {
      if (currentUser?.superAdmin) return state.students.slice();
      const set = new Set();
      checkableHomeworks().forEach(h => hwAudience(h).forEach(s => set.add(s)));
      return [...set];
    }

    function hwStreakList() {
      return hwVisibleStudents().map(s => ({ s, ...hwFailStreak(s) })).filter(x => x.n >= 2).sort((a, b) => b.n - a.n || String(a.s.name).localeCompare(String(b.s.name), "tr"));
    }

    function hwHeaderStreakPill() {
      const n = hwStreakList().length;
      return n ? `<button type="button" class="pill pill-red" style="border:none; cursor:pointer;" onclick="switchSectionTab('konu')"><img class="si" src="img/si-uyari.webp?v=4" alt="" /> ${n} öğrenci üst üste ödev yapmadı</button>` : "";
    }

    function hwStreakBoxHtml() {
      const list = hwStreakList();
      if (!list.length) return `<div class="hw-streak ok">✔ Üst üste 2+ ödevini yapmayan öğrenci yok.</div>`;
      return `<div class="hw-streak">
        <div class="hw-streak-t">⚠️ Üst üste ödev yapmayanlar <small>(${list.length} öğrenci • mentörüne her yeni durumda Telegram uyarısı gider)</small></div>
        ${list.slice(0, 30).map(x => `<div class="hw-streak-row">
          <span><b>${escapeHtml(x.s.name)}</b> <small>${escapeHtml(x.s.branch || "")}</small> — <b style="color:var(--danger);">son ${x.n} ödev</b> <small style="color:var(--muted);">${x.items.slice(0, 3).map(h => escapeHtml(h.subject + ": " + h.title)).join(" • ")}</small></span>
          <button type="button" class="chip-btn" onclick="openStudentDetailModal('${escapeHtml(x.s.id)}')">Detay</button>
        </div>`).join("")}
      </div>`;
    }

    // ---------- 13) Şube karşılaştırması ----------
    function hwBranchCompareHtml() {
      const subs = Array.from(new Set(checkableHomeworks().map(h => h.subject))).sort((a, b) => a.localeCompare(b, "tr"));
      const subj = subs.includes(state.hwCmpSubject) ? state.hwCmpSubject : "";
      const today = todayStr(0);
      const list = checkableHomeworks().filter(h => !h.student_username && (!subj || h.subject === subj) && h.due_date && h.due_date <= today && h.due_date >= todayStr(-30));
      const by = {};
      list.forEach(h => hwAudience(h).forEach(s => {
        const o = (by[s.branch] = by[s.branch] || { given: 0, complete: 0, partial: 0, missing: 0, declared: 0, open: 0, hw: new Set(), st: new Set() });
        const st = hwStatusRow(h, s.username);
        o.given++; o[st?.teacher_status || (st?.done ? "declared" : "open")]++; o.hw.add(h.id); o.st.add(s.username);
      }));
      const rows = Object.entries(by).map(([b, o]) => ({ b, o, p: hwRate(o) })).sort((a, b) => b.p - a.p);
      return `<div class="hw-cmp">
        <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; align-items:center;">
          <div class="hw-step-t" style="margin:0;">🏫 Şube karşılaştırması <small>(son 30 gün, son günü gelmiş ödevler)</small></div>
          <select style="max-width:200px;" onchange="state.hwCmpSubject=this.value; renderHomeworkTracking();"><option value="">Tüm derslerim</option>${subs.map(x => `<option ${x === subj ? "selected" : ""}>${escapeHtml(x)}</option>`).join("")}</select>
        </div>
        ${rows.length ? `<div class="table-wrap"><table class="hw-rc-table" style="margin-top:6px;">
          <thead><tr><th>Şube</th><th>Ödev</th><th>Öğrenci</th><th>✔ Tam</th><th>½ Eksik</th><th>✘ Yapmadı</th><th>Bekleyen</th><th>Yapma oranı</th></tr></thead>
          <tbody>${rows.map(({ b, o, p }, i) => `<tr><td><b>${escapeHtml(b)}</b>${i === 0 && rows.length > 1 ? " 🏆" : ""}</td><td>${o.hw.size}</td><td>${o.st.size}</td><td>${o.complete}</td><td>${o.partial}</td><td>${o.missing}</td><td>${o.declared + o.open}</td><td class="hw-rc-rate"><div class="hw-rc-bar"><span style="width:${p}%; background:${p >= 80 ? "#16a34a" : (p >= 50 ? "#f59e0b" : "#dc2626")};"></span></div><b>%${p}</b></td></tr>`).join("")}</tbody>
        </table></div>` : `<div style="color:var(--muted); font-size:0.86rem; margin-top:6px;">Son 30 günde son günü gelmiş sınıf ödevi yok.</div>`}
      </div>`;
    }

    // ---------- 14) Sınıf listesini Excel / yazdır ----------
    function hwGridExportRows() {
      const g = hwGridLast;
      if (!g || !g.cols.length) return null;
      const lab = { complete: "Tamamladı", partial: "Eksik", missing: "Yapmadı" };
      const head = ["Öğrenci", "No", ...g.cols.map(h => `${h.subject} • ${h.title} (${ddmm(h.due_date)})`), "Tam", "Eksik", "Yapmadı"];
      const body = g.students.map(s => {
        const k = { complete: 0, partial: 0, missing: 0 };
        const cells = g.cols.map(h => {
          if (!inAudience(s, h)) return "—";
          const st = hwStatusRow(h, s.username);
          const t = st?.teacher_status;
          if (t) k[t]++;
          return (t ? lab[t] : (st?.done ? "Yaptım dedi (kontrol edilmedi)" : "Kontrol edilmedi")) + (hwScoreText(st) ? ` ${hwScoreText(st)}` : "") + (st?.parent_checked ? " • veli✓" : "");
        });
        return [s.name, s.studentNo || "", ...cells, k.complete, k.partial, k.missing];
      });
      return { head, body, g };
    }

    function exportHwGridExcel(...a) { return withXLSX(() => exportHwGridExcel__x(...a)); }
    function exportHwGridExcel__x() {
      const d = hwGridExportRows();
      if (!d) return showNotice("Dışa aktarılacak ödev yok.");
      const name = `Odev_Kontrol_${d.g.cls}_${todayStr(0)}`.replace(/[^\wğüşıöçĞÜŞİÖÇ-]+/g, "_");
      if (window.XLSX) {
        const ws = XLSX.utils.aoa_to_sheet([d.head, ...d.body]);
        ws["!cols"] = d.head.map((_, i) => ({ wch: i === 0 ? 24 : (i === 1 ? 8 : 22) }));
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, String(d.g.cls).slice(0, 28) || "Sinif");
        XLSX.writeFile(wb, name + ".xlsx");
      } else {
        const esc = v => `"${String(v).replace(/"/g, '""')}"`;
        const csv = "﻿" + [d.head, ...d.body].map(r => r.map(esc).join(";")).join("\r\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        a.download = name + ".csv";
        document.body.appendChild(a); a.click(); a.remove();
      }
    }

    function printHwGrid() {
      const d = hwGridExportRows();
      if (!d) return showNotice("Yazdırılacak ödev yok.");
      const sym = { complete: "✔", partial: "½", missing: "✘" };
      const g = d.g;
      document.getElementById("reportOverlay")?.remove();
      const ov = document.createElement("div");
      ov.id = "reportOverlay";
      ov.className = "report-overlay";
      ov.innerHTML = `
        <div class="report-toolbar"><button type="button" class="primary" onclick="printParentMeetingReport()"><img class="si" src="img/si-yazdir.webp?v=4" alt="" /> Yazdır / PDF</button><button type="button" onclick="closeParentMeetingReport()">✕ Kapat</button></div>
        <div class="report-page hw-print">
          <div class="sr-head"><div class="sr-head-l"><div><div class="sr-eyebrow">Ödev Kontrol Çizelgesi</div><h1>${escapeHtml(g.cls)}${g.subj ? " • " + escapeHtml(g.subj) : ""}</h1><div class="sr-meta">${g.students.length} öğrenci • ${g.cols.length} ödev</div></div></div>
          <div class="sr-head-r"><div>${escapeHtml(formatTurkishLongDate(todayStr(0)))}</div><small>${escapeHtml(currentUser?.name || "")}</small></div></div>
          <table class="hw-print-table"><thead><tr><th>Öğrenci</th>${g.cols.map(h => `<th><div>${escapeHtml(h.subject)}</div><div class="t">${escapeHtml(h.title)}</div><div class="d">${ddmm(h.due_date)}</div></th>`).join("")}<th>✔/½/✘</th></tr></thead>
          <tbody>${g.students.map(s => { const k = { complete: 0, partial: 0, missing: 0 };
            const tds = g.cols.map(h => { if (!inAudience(s, h)) return `<td class="na">—</td>`; const st = hwStatusRow(h, s.username); const t = st?.teacher_status; if (t) k[t]++; return `<td class="${t || "none"}">${t ? sym[t] : (st?.done ? "•" : "")}</td>`; }).join("");
            return `<tr><td class="nm">${escapeHtml(s.name)}</td>${tds}<td class="sum">${k.complete}/${k.partial}/${k.missing}</td></tr>`; }).join("")}</tbody></table>
          <div class="sr-foot">✔ Tamamladı • ½ Eksik • ✘ Yapmadı • • öğrenci "yaptım" dedi, kontrol edilmedi • boş: kontrol edilmedi</div>
        </div>`;
      document.body.appendChild(ov);
      ov.addEventListener("click", e => { if (e.target === ov) closeParentMeetingReport(); });
    }

    // ---------- Takip sekmesi (yeniden) ----------
    function renderHomeworkTracking() {
      const box = document.getElementById("hwTrackWrap");
      if (!box) return;
      const scope = document.getElementById("hwScope")?.value || "mine";
      const subs = mySubjectsList();
      const mentees = new Set(state.students.filter(s => (s.mentorUsername || "").toLowerCase() === String(currentUser.username || "").toLowerCase()).map(s => s.username));
      const today = todayStr(0);
      const list = (state.bookHomeworks || []).filter(h => scope === "mine"
          ? teachesHwAny(h)
          : (currentUser.superAdmin || hwAudience(h).some(s => mentees.has(s.username)) || teachesHwAny(h)))
        .sort((a, b) => String(b.due_date || "").localeCompare(String(a.due_date || "")))
        .slice(0, 60);
      box.innerHTML = `
        ${hwStreakBoxHtml()}
        ${hwBranchCompareHtml()}
        <div class="row-actions" style="margin-top:12px;">
          <select id="hwScope" onchange="renderHomeworkTracking()" style="max-width:280px;">
            <option value="mine" ${scope === "mine" ? "selected" : ""}>Derslerimdeki ödevler</option>
            <option value="all" ${scope === "all" ? "selected" : ""}>Mentörü olduğum öğrencilerin tüm ödevleri</option>
          </select>
        </div>
        ${list.length ? list.map(h => {
          const aud = hwAudience(h);
          const done = aud.filter(s => hwDone(h, s.username));
          const late = h.due_date && h.due_date < today;
          const missing = aud.filter(s => !hwDone(h, s.username));
          const b = bookOf(h);
          const sc = hwScoreStats(h, aud);
          const photos = aud.filter(s => hwStatusRow(h, s.username)?.photo_path).length;
          return `<div class="asg-card ${late && missing.length ? "due-soon" : (missing.length ? "" : "done")}">
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <span><strong>${escapeHtml(h.subject)}: ${escapeHtml(h.title)}</strong> <small style="color:var(--muted);">• ${escapeHtml(b?.title || "")} • ${escapeHtml(audienceLabel(h))}${h.due_date ? " • son gün " + escapeHtml(ddmm(h.due_date)) : ""}${h.assignment_id ? " • 🔑 anahtarlı" : ""}</small></span>
              <span style="display:flex; gap:6px; flex-wrap:wrap;">${sc.pct !== null ? `<span class="pill pill-blue" title="${sc.n} öğrenci sonucunu girdi">Başarı %${sc.pct}</span>` : ""}${photos ? `<span class="pill" style="background:var(--surface-2); color:var(--text);">📷 ${photos}</span>` : ""}<span class="pill ${!missing.length ? "pill-green" : (late ? "pill-red" : "pill-amber")}">${done.length}/${aud.length} yaptı</span></span>
            </div>
            ${h.note ? `<div style="font-size:0.82rem; margin-top:2px;">📝 ${escapeHtml(h.note)}</div>` : ""}
            ${missing.length ? `<div style="font-size:0.8rem; margin-top:4px; color:${late ? "var(--danger)" : "var(--muted)"};">${late ? "Geciken" : "Henüz yapmayan"}: ${missing.map(s => escapeHtml(s.name)).join(", ")}</div>` : ""}
            ${teachesHwAny(h) ? `<div class="row-actions" style="margin-top:6px;">
              ${!h.student_username ? `<button type="button" class="chip-btn" onclick="openHwCopy('${escapeHtml(h.id)}')">📄 Başka şubeye kopyala</button>` : ""}
              <button type="button" class="chip-btn" onclick="giveMakeupHomework('${escapeHtml(h.id)}')">🔁 Telafi ver</button>
              <button type="button" class="chip-btn" onclick="deleteBookHomework('${escapeHtml(h.id)}')">Sil</button></div>` : ""}
          </div>`;
        }).join("") : `<div style="color:var(--muted); font-size:0.86rem; margin-top:6px;">Bu görünümde ödev yok.</div>`}`;
    }

    // ---------- Öğrenci ödev sekmesi (yeniden) ----------
    function renderStudentHomework() {
      const box = document.getElementById("stuHomeworkBox");
      if (!box || currentUser?.role !== "student") return;
      const stu = state.students.find(s => s.id === currentUser.id);
      if (!stu) return;
      const today = todayStr(0);
      const list = myHomeworks(stu);
      const open = list.filter(h => !hwDone(h, stu.username));
      const late = open.filter(h => h.due_date && h.due_date < today);
      const badge = document.getElementById("stuHwTabBadge");
      if (badge) { badge.textContent = open.length || ""; badge.classList.toggle("hidden", !open.length); }
      if (!list.length) {
        box.innerHTML = emptyStateHtml("📋", "Ödev yok", "Branş öğretmenlerin kitaplardan ödev verdiğinde burada ders ders listelenir.");
        return;
      }
      const bySub = {};
      list.forEach(h => { (bySub[h.subject] = bySub[h.subject] || []).push(h); });
      const doneN = list.length - open.length;
      const rate = hwRate(hwReportCard(stu).total);
      box.innerHTML = `
        <div class="info-box" style="margin-top:0;">
          <strong>${doneN}/${list.length} ödev tamam</strong>${late.length ? ` • <span style="color:var(--danger); font-weight:700;">${late.length} geciken</span>` : ""}${open.length - late.length ? ` • ${open.length - late.length} bekleyen` : ""}${rate !== null ? ` • ödev yapma oranın <b>%${rate}</b>` : ""}
          <div class="wp-progress"><span style="width:${Math.round(doneN / list.length * 100)}%"></span></div>
          <small style="color:var(--muted);">📷 Ödevini bitirince sayfanın fotoğrafını ekle; hem "yaptım" işaretlenir hem velin ve öğretmenin görür.</small>
        </div>
        ${(() => { const sp = open.filter(h => h.student_username); return sp.length ? `<div class="ih-stu-box"><b><img class="si" src="img/si-yildiz.webp?v=4" alt="" /> Sana özel ödevler (${sp.length})</b>${sp.map(h => `<div class="ih-stu-item"><span>${escapeHtml(h.subject)} • ${escapeHtml(h.title)}</span><small>${h.due_date ? "⏰ " + ddmm(h.due_date) : ""}</small>${h.note ? `<div class="ih-note">💬 ${escapeHtml(h.note)}</div>` : ""}</div>`).join("")}</div>` : ""; })()}
        ${Object.entries(bySub).sort().map(([sub, hs]) => `
          <h4 style="margin:12px 0 4px;">${escapeHtml(sub)} <small style="color:var(--muted); font-weight:500;">${hs.filter(h => hwDone(h, stu.username)).length}/${hs.length}</small></h4>
          ${hs.sort((a, b) => String(a.due_date || "9999").localeCompare(String(b.due_date || "9999"))).map(h => {
            const st = hwStatusRow(h, stu.username);
            const ok = hwDone(h, stu.username);
            const isLate = !ok && h.due_date && h.due_date < today;
            const isToday = !ok && h.due_date === today;
            const b = bookOf(h);
            const asg = h.assignment_id ? (state.assignments || []).find(a => a.id === h.assignment_id) : null;
            const asgDone = asg ? Boolean(submissionOf(asg, stu.username)) : false;
            const t = st?.teacher_status;
            const hid = escapeHtml(h.id);
            return `<div class="asg-card ${ok ? "done" : (isLate || isToday ? "due-soon" : "")}" style="display:flex; gap:10px; align-items:flex-start;">
              <input type="checkbox" ${ok ? "checked" : ""} ${hwLocked(h) ? "disabled title=\"Son giriş süresi doldu\"" : ""} onchange="toggleHomeworkDone('${hid}')" aria-label="Yaptım" style="margin-top:4px; width:20px; height:20px;" />
              <div style="flex:1; min-width:0;">
                <div><strong>${escapeHtml(b?.title || "")}</strong> • ${escapeHtml(h.title)}${String(h.title).startsWith("Telafi:") ? ` <span class="pill pill-amber">Telafi</span>` : ""}${h.student_username && !String(h.title).startsWith("Telafi:") ? ` <span class="pill ih-pill">${si("yildiz")} Sana özel</span>` : ""}</div>
                ${hwDeadline(h) ? `<div class="hw-cut ${hwLocked(h) ? "locked" : ""}">${hwLocked(h) ? "🔒 Son giriş süresi doldu" : "⏰ Son giriş"}: ${escapeHtml(hwDeadlineText(h))}${hwLate(h, stu.username) ? ` <span class="pill pill-amber">⏱️ Geç girildi</span>` : ""}</div>` : ""}
                <div style="font-size:0.78rem; color:${isLate ? "var(--danger)" : "var(--muted)"};">${h.due_date ? (isLate ? "⚠️ Gecikti — son gün " : (isToday ? "⏰ Bugün son gün — " : "Son gün ")) + escapeHtml(formatTurkishLongDate(h.due_date)) : "Süre yok"}${ok ? " • ✅ yapıldı" : ""}${st?.parent_checked ? " • 👪 veli kontrol etti" : ""}</div>
                ${t ? `<div style="margin-top:4px;"><span class="pill ${TSTAT[t].cls}">Öğretmen kontrolü: ${TSTAT[t].icon} ${TSTAT[t].label}</span>${st.teacher_note ? ` <small>“${escapeHtml(st.teacher_note)}”</small>` : ""}</div>` : ""}${kbTPhotoHtml(st)}
                ${h.note ? `<div style="font-size:0.82rem; margin-top:2px;">📝 ${escapeHtml(h.note)}</div>` : ""}
                <div class="hw-stu-tools">
                  ${st?.photo_path ? `${hwPhotoThumb(st)} <button type="button" class="chip-btn" onclick="pickHwPhoto('${hid}')">📷 Değiştir</button> <button type="button" class="chip-btn" onclick="removeHwPhoto('${hid}')">Kaldır</button>`
                    : (photoConsentOk(stu.username) ? `<button type="button" class="chip-btn hw-photo-btn" onclick="pickHwPhoto('${hid}')">📷 Fotoğrafını ekle</button>` : `<button type="button" class="chip-btn" onclick="maybeAskConsent(true)" title="Fotoğraf yüklemek için KVKK açık rızası gerekir">📷 Fotoğraf için izin ver</button>`)}
                  <details class="hw-score" ${hwScoreText(st) ? "" : ""}><summary>${hwScoreText(st) ? "📝 Sonucun: <b>" + hwScoreText(st) + "</b>" : "📝 Doğru/yanlış sayını yaz"}</summary>
                    <div class="hw-score-row">
                      <label>D <input id="hwC_${hid}" type="number" min="0" max="999" inputmode="numeric" value="${st?.correct_n ?? ""}" /></label>
                      <label>Y <input id="hwW_${hid}" type="number" min="0" max="999" inputmode="numeric" value="${st?.wrong_n ?? ""}" /></label>
                      <label>B <input id="hwB_${hid}" type="number" min="0" max="999" inputmode="numeric" value="${st?.blank_n ?? ""}" /></label>
                      <button type="button" class="success" onclick="saveHwScore('${hid}')">Kaydet</button>
                    </div>
                  </details>
                </div>
                ${asg ? `<div style="margin-top:4px;">${asgDone ? `<span class="pill pill-green">Cevaplar gönderildi</span>` : `<button type="button" class="chip-btn" onclick="switchSectionTab('stu_entry', 'stuAssignmentsBox')">🔑 Cevaplarını işaretle</button>`}</div>` : ""}
              </div>
            </div>`;
          }).join("")}`).join("")}
        <details class="panel" style="margin-top:12px;"><summary>📒 Ödev karnem</summary><div class="panel-body">${hwReportCardHtml(stu, { noTitle: true })}</div></details>`;
      hydrateHwThumbs(box); kbHydrateTP(box);
      try { renderCastleBoxes(); } catch (_) {}
    }

    // ---------- Veli: fotoğraflı kontrol + onay (yeniden) ----------
    function renderParentHomeworkCheck(stu) {
      const box = document.getElementById("parentHomeworkBox");
      if (!box || !stu) return;
      const today = todayStr(0);
      const list = myHomeworks(stu)
        .filter(h => !h.due_date || (h.due_date >= todayStr(-7) && h.due_date <= todayStr(7)) || (!hwParentChecked(h, stu.username) && h.due_date < today && h.due_date >= todayStr(-14)))
        .sort((a, b) => String(a.due_date || "9999").localeCompare(String(b.due_date || "9999")));
      if (!list.length) { const sp = myHomeworks(stu).filter(h => h.student_username && !hwDone(h, stu.username)); box.innerHTML = (sp.length ? `<div class="ih-stu-box"><b><img class="si" src="img/si-yildiz.webp?v=4" alt="" /> Çocuğunuza özel ödevler</b>${sp.map(h => `<div class="ih-stu-item"><span>${escapeHtml(h.subject)} • ${escapeHtml(h.title)}</span>${h.note ? `<div class="ih-note">💬 ${escapeHtml(h.note)}</div>` : ""}</div>`).join("")}</div>` : "") + `<div style="color:var(--muted); font-size:0.86rem;">Bu hafta kontrol edilecek kitap ödevi yok.</div>` + hwReportCardHtml(stu); return; }
      const waiting = list.filter(h => !hwParentChecked(h, stu.username)).length;
      list.sort((a, b) => (b.student_username ? 1 : 0) - (a.student_username ? 1 : 0));
      const spAll = myHomeworks(stu).filter(h => h.student_username);
      const spOpen = spAll.filter(h => !hwDone(h, stu.username));
      const spBox = spAll.length ? `<div class="ih-stu-box"><b><img class="si" src="img/si-yildiz.webp?v=4" alt="" /> Öğretmenin çocuğunuza özel verdiği ödevler</b> <small class="muted">${spAll.length - spOpen.length}/${spAll.length} tamamlandı</small>${spOpen.map(h => `<div class="ih-stu-item"><span>${escapeHtml(h.subject)} • ${escapeHtml(h.title)}</span><small>${h.due_date ? "⏰ " + ddmm(h.due_date) : ""}</small>${h.note ? `<div class="ih-note">💬 ${escapeHtml(h.note)}</div>` : ""}</div>`).join("") || `<div class="ih-stu-item"><span>Hepsi yapıldı 👏</span></div>`}</div>` : "";
      const withPhoto = list.filter(h => hwStatusRow(h, stu.username)?.photo_path && !hwParentChecked(h, stu.username)).length;
      box.innerHTML = spBox + `<small style="color:var(--muted); display:block; margin-bottom:6px;">Çocuğunuzun eklediği ödev fotoğrafına bakıp ya da defterini birlikte kontrol edip "Kontrol ettim"e basın; öğretmen de görür. Teslimden 2 gün önce ve bir önceki akşam 20:30'da Telegram'dan hatırlatma gelir.</small>
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:6px;">${waiting ? `<span class="pill pill-amber">${waiting} ödev veli kontrolü bekliyor</span>` : `<span class="pill pill-green">Tüm ödevler kontrol edildi 👏</span>`}${withPhoto ? `<span class="pill pill-blue">📷 ${withPhoto} fotoğraf onayınızı bekliyor</span>` : ""}</div>
        ${list.map(h => {
          const st = hwStatusRow(h, stu.username);
          const done = hwDone(h, stu.username), pc = hwParentChecked(h, stu.username);
          const isLate = h.due_date && h.due_date < today;
          const isSoon = h.due_date === todayStr(1) || h.due_date === todayStr(2);
          const t = st?.teacher_status;
          return `<div class="asg-card ${h.student_username ? "ih-card" : ""} ${pc ? "done" : (isSoon || isLate ? "due-soon" : "")}">
            ${h.student_username && h.note ? `<div class="ih-note-p">💬 Öğretmen notu: ${escapeHtml(h.note)}</div>` : ""}
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <span><strong>${escapeHtml(h.subject)}</strong> • ${escapeHtml(bookOf(h)?.title || "")} • ${escapeHtml(h.title)}${h.student_username ? ` <span class="pill ih-pill">⭐ Kişiye özel</span>` : ""}</span>
              <span class="pill ${done ? "pill-green" : (isLate ? "pill-red" : "pill-amber")}">${done ? "Öğrenci: yaptım ✅" : (isLate ? "Öğrenci işaretlemedi ⚠️" : "Öğrenci henüz işaretlemedi")}</span>
            </div>
            <div style="font-size:0.78rem; color:var(--muted); margin-top:2px;">${h.due_date ? (h.due_date === todayStr(1) ? "⏰ Yarın kontrol günü — " : (h.due_date === todayStr(2) ? "📅 2 gün sonra teslim — " : "Kontrol/son gün: ")) + escapeHtml(formatTurkishLongDate(h.due_date)) : ""}${h.note ? " • 📝 " + escapeHtml(h.note) : ""}${hwScoreText(st) ? " • Sonuç: <b>" + hwScoreText(st) + "</b>" : ""}</div>
            ${st?.photo_path ? `<div class="hw-parent-photo">${hwPhotoThumb(st, "lg")}<small>Fotoğrafa dokunarak büyütebilirsiniz.</small></div>` : (done ? `<div style="font-size:0.78rem; color:var(--muted); margin-top:4px;">📷 Fotoğraf eklenmemiş; defterinden kontrol edebilirsiniz.</div>` : "")}
            ${t ? `<div style="margin-top:4px;"><span class="pill ${TSTAT[t].cls}">Öğretmen kontrolü: ${TSTAT[t].icon} ${TSTAT[t].label}</span>${st.teacher_note ? ` <small>“${escapeHtml(st.teacher_note)}”</small>` : ""}</div>` : ""}
            ${kbTPhotoHtml(st)}
            <div class="row-actions" style="margin-top:6px;">${pc
              ? `<span class="pill pill-green">👪 Veli onayladı • ${escapeHtml(fmtDateTimeTr(st?.parent_checked_at))}</span> <button type="button" class="chip-btn" onclick="toggleParentCheck('${escapeHtml(h.id)}')">Geri al</button>`
              : `<button type="button" class="success" onclick="toggleParentCheck('${escapeHtml(h.id)}')">${st?.photo_path ? "👪 Fotoğrafı gördüm, onaylıyorum" : "👪 Veli olarak kontrol ettim"}</button>`}</div>
          </div>`;
        }).join("")}
        <details class="panel" style="margin-top:10px;"><summary>📒 Ödev karnesi</summary><div class="panel-body">${hwReportCardHtml(stu, { noTitle: true })}</div></details>`;
      hydrateHwThumbs(box);
    }

    // ---------- Veli & mentör özeti (karneli) ----------
    function homeworkSummaryHtml(stu) {
      const list = myHomeworks(stu);
      if (!list.length) return "";
      const today = todayStr(0);
      const bySub = {};
      list.forEach(h => {
        const o = (bySub[h.subject] = bySub[h.subject] || { total: 0, done: 0, late: [] });
        o.total++;
        if (hwDone(h, stu.username)) o.done++;
        else if (h.due_date && h.due_date < today) o.late.push(`${bookOf(h)?.title || ""} ${h.title}`.trim());
      });
      const lateAll = Object.values(bySub).reduce((a, o) => a + o.late.length, 0);
      const streak = hwFailStreak(stu);
      return `<div class="info-box" style="margin-top:8px;">
        <strong><img class="si" src="img/si-kopyala.webp?v=4" alt="" /> Kitap Ödevleri:</strong> ${list.filter(h => hwDone(h, stu.username)).length}/${list.length} tamam${lateAll ? ` • <span style="color:var(--danger); font-weight:700;">${lateAll} geciken</span>` : ""}${streak.n >= 2 ? ` • <span class="pill pill-red">Son ${streak.n} ödevi üst üste yapmadı</span>` : ""}
        <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">${Object.entries(bySub).map(([k, o]) => `<span class="pill ${o.late.length ? "pill-red" : (o.done === o.total ? "pill-green" : "pill-amber")}" title="${escapeHtml(o.late.join(", "))}">${escapeHtml(k)} ${o.done}/${o.total}</span>`).join("")}</div>
        ${lateAll ? `<div style="font-size:0.8rem; margin-top:6px;">Geciken: ${Object.entries(bySub).filter(([, o]) => o.late.length).map(([k, o]) => `<b>${escapeHtml(k)}</b> – ${escapeHtml(o.late.join(", "))}`).join(" • ")}</div>` : ""}
        <div style="margin-top:8px;">${hwReportCardHtml(stu)}</div>
      </div>`;
    }

    // =========================================================
    // SINIF BAZINDA DERS ÖĞRETMENİ (şube × ders → öğretmen)
    // =========================================================
    function lowerU(x) { return String(x || "").toLocaleLowerCase("tr-TR"); }

    function classTeacherRows() {
      if (!Array.isArray(state.classTeachers)) {
        // Yerel/demo ya da ilk yükleme: öğretmen kayıtlarındaki ders × şube bilgisinden türet
        const rows = [];
        (state.teachers || []).forEach(t => (t.teachBranches || []).forEach(b => (t.subjects || []).forEach(s => {
          if (!rows.some(r => r.branch === b && r.subject === s)) rows.push({ branch: b, subject: s, teacher_username: t.username });
        })));
        state.classTeachers = rows;
      }
      return state.classTeachers;
    }
    function teacherOf(branch, subject) {
      return (classTeacherRows().find(r => r.branch === branch && r.subject === subject) || {}).teacher_username || "";
    }
    function myClassPairs() {
      const u = lowerU(currentUser?.username);
      return classTeacherRows().filter(r => lowerU(r.teacher_username) === u);
    }
    function mySubjectsList() {
      if (!currentUser || currentUser.role !== "teacher") return [];
      if (saFull()) return ALL_SUBJECTS;
      return Array.from(new Set(myClassPairs().map(r => r.subject)));
    }
    function myTeachBranches() {
      if (!currentUser || currentUser.role !== "teacher") return [];
      return Array.from(new Set(myClassPairs().map(r => r.branch))).sort((a, b) => a.localeCompare(b, "tr"));
    }
    function canTeachIn(subject, branch) {
      if (!currentUser || currentUser.role !== "teacher") return false;
      if (saFull()) return true;
      return myClassPairs().some(r => r.subject === subject && r.branch === branch);
    }
    function teachesHw(h) {
      if (!currentUser || currentUser.role !== "teacher") return false;
      if (currentUser.superAdmin) return true;
      if (h.student_username) return canTeachIn(h.subject, state.students.find(s => s.username === h.student_username)?.branch);
      if (h.branch) return canTeachIn(h.subject, h.branch);
      return false;
    }
    function teachesHwAny(h) {
      if (!currentUser || currentUser.role !== "teacher") return false;
      return Boolean(currentUser.superAdmin || teachesHw(h) || hwAudience(h).some(s => canTeachIn(h.subject, s.branch)));
    }
    function hwCanCheckStudent(h, s) {
      if (!currentUser || currentUser.role !== "teacher") return false;
      return Boolean(currentUser.superAdmin || canTeachIn(h.subject, s.branch) || lowerU(s.mentorUsername) === lowerU(currentUser.username));
    }

    function syncLocalTeacherSummary() {
      (state.teachers || []).forEach(t => {
        const mine = classTeacherRows().filter(r => lowerU(r.teacher_username) === lowerU(t.username));
        t.subjects = Array.from(new Set(mine.map(r => r.subject)));
        t.teachBranches = Array.from(new Set(mine.map(r => r.branch)));
      });
    }

    function allClassBranches() {
      return Array.from(new Set([...(state.branches || []), ...state.students.map(s => s.branch)].filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));
    }

    // ---------- Süper Admin: sınıf × ders öğretmen tablosu ----------
    function renderBranchTeacherAdmin() {
      const box = document.getElementById("branchTeacherBox");
      if (!box || !currentUser?.superAdmin) return;
      const track = TRACKS.includes(state.ctTrack) ? state.ctTrack : "LGS";
      const brs = allClassBranches().filter(b => branchTrack(b) === track);
      const subs = getDailySubjectsForTrack(track);
      const teachers = state.teachers.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"));
      const empty = brs.reduce((a, b) => a + subs.filter(s => !teacherOf(b, s)).length, 0);
      const tName = u => (state.teachers.find(t => lowerU(t.username) === lowerU(u)) || {}).name || u;
      const summary = teachers.map(t => {
        const mine = classTeacherRows().filter(r => lowerU(r.teacher_username) === lowerU(t.username));
        if (!mine.length) return `<div class="ct-sum-row"><b>${escapeHtml(t.name)}</b> <span style="color:var(--muted);">— atama yok</span></div>`;
        const bySub = {};
        mine.forEach(r => (bySub[r.subject] = bySub[r.subject] || []).push(r.branch));
        return `<div class="ct-sum-row"><b>${escapeHtml(t.name)}</b> — ${Object.entries(bySub).map(([s, b]) => `${escapeHtml(s)} <small>(${escapeHtml(b.sort((x, y) => x.localeCompare(y, "tr", { numeric: true })).join(", "))})</small>`).join(" • ")}</div>`;
      }).join("");
      box.innerHTML = `
        <small style="color:var(--muted); display:block; margin-bottom:8px;">Her sınıfın her dersine ayrı öğretmen seçin. Öğretmen yalnızca atandığı sınıfta o dersin kitabını kullanıp ödev verebilir, kontrol edebilir ve o sınıfın netlerini görür. Bir ders bütün kademelere tek öğretmene bağlanmaz. Mentörlük ayrıca öğrenci kaydından belirlenir.</small>
        <div class="chip-row" style="margin-bottom:8px;">
          ${TRACKS.map(t => `<button type="button" class="chip-btn ${t === track ? "hw-tab-on" : ""}" onclick="state.ctTrack='${t}'; renderBranchTeacherAdmin();">${trackShort(t)} sınıfları <small>${allClassBranches().filter(b => branchTrack(b) === t).length}</small></button>`).join("")}
          ${empty ? `<span class="pill pill-amber" style="align-self:center;">${empty} boş atama</span>` : (brs.length ? `<span class="pill pill-green" style="align-self:center;">Tüm dersler atanmış ✔</span>` : "")}
        </div>
        ${brs.length ? `<div class="g-wrap"><table class="ct-table">
          <thead><tr><th class="g-sticky">Sınıf</th>${subs.map(s => `<th>${escapeHtml(s)}</th>`).join("")}</tr></thead>
          <tbody>${brs.map(b => `<tr><th class="g-sticky">${escapeHtml(b)} <small>${state.students.filter(s => s.branch === b).length} öğr.</small></th>${subs.map(s => { const cur = teacherOf(b, s);
            return `<td class="${cur ? "" : "ct-empty"}"><select aria-label="${escapeHtml(b + " " + s)} öğretmeni" data-b="${escapeHtml(b)}" data-s="${escapeHtml(s)}" onchange="setClassTeacher(this.dataset.b, this.dataset.s, this.value)">
              <option value="">—</option>${teachers.map(t => `<option value="${escapeHtml(t.username)}" ${lowerU(t.username) === lowerU(cur) ? "selected" : ""}>${escapeHtml(t.name)}</option>`).join("")}
              ${cur && !teachers.some(t => lowerU(t.username) === lowerU(cur)) ? `<option value="${escapeHtml(cur)}" selected>${escapeHtml(tName(cur))}</option>` : ""}
            </select></td>`; }).join("")}</tr>`).join("")}</tbody>
        </table></div>` : `<div style="color:var(--muted);">${track} sınıfı yok.</div>`}
        <div class="ct-sum"><div class="hw-step-t" style="margin-bottom:4px;">Öğretmenlere göre özet</div>${summary}</div>`;
    }

    async function setClassTeacher(branch, subject, username) {
      if (!currentUser?.superAdmin) return;
      if (usingCloudData()) {
        const q = username
          ? supaClient.from("class_teachers").upsert({ branch, subject, teacher_username: username }, { onConflict: "branch,subject" })
          : supaClient.from("class_teachers").delete().eq("branch", branch).eq("subject", subject);
        const { error } = await q;
        if (error) { alert("Kaydedilemedi: " + error.message); return renderBranchTeacherAdmin(); }
      }
      const rows = classTeacherRows().filter(r => !(r.branch === branch && r.subject === subject));
      if (username) rows.push({ branch, subject, teacher_username: username });
      state.classTeachers = rows;
      syncLocalTeacherSummary();
      saveState();
      renderBranchTeacherAdmin();
      const t = state.teachers.find(x => x.username === username);
      showNotice(`${branch} • ${subject}: ${username ? (t?.name || username) : "atama kaldırıldı"}`);
    }

    // =========================================================
    // KVKK • KULLANIM REHBERİ • TELEGRAM/KVKK DURUMU • SİSTEM DURUMU • YEDEK PROVASI
    // =========================================================
    const KVKK_VERSION = "2026-12";
    const CRON_LABELS = {
      "telegram-risk-kontrol": "Risk uyarıları (mentöre)",
      "telegram-odev-takip": "Ödev hatırlatmaları ve kontrol özeti",
      "telegram-ilk-hatirlatma": "Kayıt girmeyenlere ilk hatırlatma",
      "telegram-ogretmen-ara-rapor": "Öğretmen ara raporu",
      "telegram-aksam-bildirimi": "Akşam veli/öğrenci bildirimi",
      "telegram-ogretmen-gun-sonu": "Öğretmen gün sonu raporu",
      "haftalik-yedek": "Haftalık otomatik yedek",
      "odev-sablonlari": "Tekrarlanan ödevleri oluşturma",
      "odev-foto-temizligi": "60 günlük fotoğraf temizliği"
    };

    function kvkkTextHtml() {
      return `
        <p><b>Veri sorumlusu:</b> Yakup Gürpınar (Ykp's Takip). Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) 10. maddesi uyarınca sizi bilgilendirmek için hazırlanmıştır.</p>
        <p><b>İşlenen veriler:</b> Öğrencinin adı soyadı, okul numarası, şubesi ve kademesi; günlük soru sayıları, deneme sonuçları, konu eksikleri ve yanlış soru kayıtları; kitap ödevlerinin durumu, doğru/yanlış sayıları ve öğrencinin yüklediği ödev fotoğrafları; öğretmen notları; veli ve öğrencinin Telegram'a bağlanması hâlinde Telegram sohbet kimliği.</p>
        <p><b>Amaç:</b> Öğrencinin çalışmasını ve ödevlerini takip etmek, öğretmen–öğrenci–veli arasında bilgilendirme ve hatırlatma yapmak, rehberlik ve veli görüşmesi raporları hazırlamak.</p>
        <p><b>Hukuki sebep:</b> Eğitim ve rehberlik hizmetinin yürütülmesi için veri sorumlusunun meşru menfaati (KVKK m. 5/2-f). Ödev fotoğrafları ve Telegram bildirimleri ise yalnızca <b>açık rızanız</b> ile işlenir (KVKK m. 5/1); rızanızı her zaman geri alabilirsiniz.</p>
        <p><b>Aktarım:</b> Veriler, sistemin altyapısını sağlayan Supabase (veritabanı ve dosya depolama; sunucuları yurt dışında olabilir) ve bildirimler için Telegram üzerinden işlenir. Yurt dışına aktarım açık rızanıza dayanır. Veriler reklam ya da ticari amaçla üçüncü kişilerle paylaşılmaz.</p>
        <p><b>Saklama süresi:</b> Ödev fotoğrafları ödevin son gününden <b>60 gün sonra otomatik silinir</b>. Diğer kayıtlar öğrencinin takip süresi boyunca ve sonrasında en fazla 1 yıl saklanır, ardından silinir.</p>
        <p><b>Haklarınız (KVKK m. 11):</b> Verilerinizin işlenip işlenmediğini öğrenme, bilgi isteme, düzeltilmesini ya da silinmesini isteme, itiraz etme ve zararın giderilmesini talep etme haklarınız vardır. Başvurularınızı öğretmeninize ya da veri sorumlusuna iletebilirsiniz.</p>
        <p style="color:var(--muted); font-size:0.78rem;">Sürüm ${KVKK_VERSION}</p>`;
    }

    function openKvkkText() {
      const ov = hwDialog("🔒 KVKK Aydınlatma Metni", `<div class="kvkk-text">${kvkkTextHtml()}</div>
        ${currentUser && currentUser.role !== "teacher" ? `<div class="row-actions"><button type="button" class="chip-btn" onclick="closeHwDialog(); maybeAskConsent(true);">Onaylarımı güncelle</button></div>` : ""}`);
      ov.querySelector(".hw-dlg").style.maxWidth = "680px";
    }

    function consentRow(username, role) {
      return (state.consents || []).find(c => c.username === username && c.role === role && c.version === KVKK_VERSION) || null;
    }
    function photoConsentOk(username) {
      return (state.consents || []).some(c => c.username === username && c.version === KVKK_VERSION && c.photo_ok);
    }

    async function loadConsents() {
      if (!usingCloudData() || !currentUser) return;
      try {
        let q = supaClient.from("consents").select("*").eq("version", KVKK_VERSION).limit(5000);
        if (currentUser.role !== "teacher") {
          const stu = currentUser.role === "parent" ? getLinkedStudentForParent() : state.students.find(s => s.id === currentUser.id);
          if (!stu) return;
          q = q.eq("username", stu.username);
        }
        const { data, error } = await q;
        if (!error) { state.consents = data || []; saveState(); }
      } catch (err) { cloudLoadFail("onaylar", err); }
    }

    function consentSubject() {
      if (!currentUser || currentUser.role === "teacher") return null;
      const stu = currentUser.role === "parent" ? getLinkedStudentForParent() : state.students.find(s => s.id === currentUser.id);
      return stu ? { stu, role: currentUser.role === "parent" ? "parent" : "student" } : null;
    }

    function maybeAskConsent(force = false) {
      const cs = consentSubject();
      if (!cs) return;
      const cur = consentRow(cs.stu.username, cs.role);
      if (cur && !force) return;
      const isParent = cs.role === "parent";
      const ov = hwDialog("🔒 Kişisel verilerin korunması", `
        <div style="font-size:0.86rem; margin-bottom:8px;">${isParent ? `Sayın veli, ${escapeHtml(cs.stu.name)} için` : "Sevgili öğrenci,"} sistemi kullanmaya devam etmeden önce lütfen aydınlatma metnini okuyun.</div>
        <div class="kvkk-text kvkk-scroll">${kvkkTextHtml()}</div>
        <label class="kvkk-check"><input type="checkbox" id="kvkkRead" ${cur ? "checked" : ""} /> <span>Aydınlatma metnini okudum ve anladım. <b>(zorunlu)</b></span></label>
        <label class="kvkk-check"><input type="checkbox" id="kvkkPhoto" ${cur?.photo_ok ? "checked" : ""} /> <span>Ödev fotoğraflarının yüklenmesine ve öğretmen${isParent ? "" : "im"} ile velinin görmesine açık rıza veriyorum. <small>(isteğe bağlı — vermezseniz fotoğraf yüklenemez, ödev yine işaretlenebilir)</small></span></label>
        <label class="kvkk-check"><input type="checkbox" id="kvkkNotify" ${cur?.notify_ok ? "checked" : ""} /> <span>Telegram bildirimleri ve yurt dışında barındırılan altyapı (Supabase, Telegram) üzerinden verilerin işlenmesine açık rıza veriyorum. <small>(isteğe bağlı)</small></span></label>
        <div class="row-actions">
          <button type="button" class="primary" onclick="saveConsent()">Kaydet ve devam et</button>
          ${cur ? `<button type="button" onclick="closeHwDialog()">Vazgeç</button>` : `<button type="button" onclick="closeHwDialog(true); logout();">Çıkış yap</button>`}
        </div>`, { locked: !cur });
      ov.querySelector(".hw-dlg").style.maxWidth = "680px";
    }

    async function saveConsent() {
      const cs = consentSubject();
      if (!cs) return;
      if (!document.getElementById("kvkkRead")?.checked) return alert("Devam etmek için aydınlatma metnini okuduğunuzu onaylayın.");
      const row = {
        username: cs.stu.username, role: cs.role, version: KVKK_VERSION,
        photo_ok: Boolean(document.getElementById("kvkkPhoto")?.checked),
        notify_ok: Boolean(document.getElementById("kvkkNotify")?.checked),
        accepted_at: new Date().toISOString()
      };
      if (usingCloudData()) {
        const { error } = await supaClient.from("consents").upsert(row, { onConflict: "username,role,version" });
        if (error) return alert("Onay kaydedilemedi: " + error.message);
      }
      state.consents = [...(state.consents || []).filter(c => !(c.username === row.username && c.role === row.role && c.version === row.version)), row];
      saveState();
      closeHwDialog(true);
      if (currentUser.role === "student") renderStudentHomework();
      showNotice("Teşekkürler, tercihiniz kaydedildi.");
    }

    // ---------- Kullanım rehberi ----------
    const HELP_GUIDES = {
      student: { title: "🎒 Öğrenci", items: [
        ["Her akşam kaydını gir", "Giriş sekmesinde o gün çözdüğün soru sayılarını ders ders yaz ve kaydet. Öğretmenin anında görür."],
        ["Ödevlerin", "Ödev sekmesinde kitap ödevlerin ders ders listelenir. Bitirince sayfanın fotoğrafını ekle (📷) ya da kutucuğu işaretle; istersen doğru/yanlış sayını yaz."],
        ["Telafi ödevi", "Öğretmen eksik ya da yapılmamış ödev için sana özel \"Telafi\" ödevi verebilir; aynı yerden yaparsın."],
        ["Takıldığın yer", "Takıldığın soruyu \"Takıldım\" kutusuyla öğretmenine iletebilirsin."],
        ["Telegram", "Panelindeki \"Telegram'a Bağlan\" düğmesine bas, açılan Telegram'da Başlat'a dokun. Ödev ve kayıt hatırlatmaları gelir."]
      ]},
      parent: { title: "👪 Veli", items: [
        ["Giriş", "Veli sekmesinden çocuğunuzun öğrenci numarası ve şifresiyle girersiniz."],
        ["Ödev kontrolü", "Kitap ödevleri bölümünde çocuğunuzun eklediği fotoğrafı açıp \"Fotoğrafı gördüm, onaylıyorum\" düğmesine basın. Fotoğraf yoksa defterine bakıp \"Veli olarak kontrol ettim\"i kullanın. Öğretmen onayınızı görür."],
        ["Hatırlatmalar", "Teslimden 2 gün önce ve bir önceki akşam 20:30'da Telegram'dan hatırlatma gelir."],
        ["Telegram'a bağlanma", "1) Panelde \"Telegram'a Bağlan\" düğmesine basın. 2) Açılan Telegram'da \"Başlat\"a dokunun. 3) \"Bağlandınız\" mesajını görünce işlem tamamdır. Telegram yüklü değilse önce uygulamayı kurun."],
        ["Karne ve rapor", "Ödev karnesinde ders ders ödev yapma oranını görürsünüz."]
      ]},
      teacher: { title: "🧑‍🏫 Öğretmen", items: [
        ["Sınıflarınız", "Hangi sınıfta hangi derse girdiğinizi Süper Admin belirler (Sınıf Ders Öğretmenleri). Yalnızca atandığınız sınıfta ödev verip kontrol edebilirsiniz."],
        ["Ödev ver", "Ödev Planı › Ödev Ver: sınıf → kitap → ünite → son gün. 🎯 sınıfın zayıf konularını, takvim şeridi o günkü ödev yükünü gösterir. \"Her hafta tekrarla\" ile şablon kurabilirsiniz."],
        ["Kontrol et", "Kontrol Et › Sınıf listesi: hücreye dokundukça ? → ✔ → ½ → ✘. ⚡ \"yaptım\" diyenleri tam sayar. 📷 öğrencinin fotoğrafını açar. Telefonda Ödev ödev görünümünde satırı sağa/sola kaydırabilirsiniz."],
        ["Telafi ve notlar", "Eksik/Yapmadı olanlara 🔁 ile telafi ödevi verin; hazır notlarla hızlı not düşün."],
        ["Takip", "Takip sekmesinde üst üste ödev yapmayanlar ve şube karşılaştırması bulunur. Sınıf listesini Excel'e aktarabilir ya da yazdırabilirsiniz."],
        ["Telegram & KVKK durumu", "Kullanıcı & Ayarlar sekmesindeki tablo, öğrencilerinizin ve velilerinin Telegram'a bağlanıp bağlanmadığını ve KVKK onayını gösterir; eksiklere hatırlatma metni kopyalayabilirsiniz."]
      ]}
    };

    function openHelpGuide(which) {
      const role = which || (currentUser?.role === "teacher" ? "teacher" : (currentUser?.role || "all"));
      const keys = role === "all" ? ["student", "parent", "teacher"] : [role];
      const ov = hwDialog("❓ Nasıl kullanılır?", `
        <div class="help-sign"><img src="img/mascot-signature.webp" alt="Yakup Gürpınar — Fen • Matematik • Bilişim" /><div><b>Ykp's Takip</b><div>Yakup Gürpınar tarafından öğrencilerin günlük çalışmasını, ödevlerini ve sınav hazırlığını kolayca takip etmek için geliştirildi.</div></div></div>
        ${role === "all" ? "" : `<div class="chip-row" style="margin-bottom:8px;">${["student", "parent", "teacher"].map(k => `<button type="button" class="chip-btn ${k === role ? "hw-tab-on" : ""}" onclick="openHelpGuide('${k}')">${HELP_GUIDES[k].title}</button>`).join("")}</div>`}
        ${keys.map(k => `<div class="help-block"><h4>${HELP_GUIDES[k].title}</h4><ol>${HELP_GUIDES[k].items.map(([t, d]) => `<li><b>${escapeHtml(t)}:</b> ${escapeHtml(d)}</li>`).join("")}</ol></div>`).join("")}
        <div class="row-actions"><button type="button" class="chip-btn" onclick="openKvkkText()"><img class="si" src="img/si-kilit.webp?v=4" alt="" /> KVKK Aydınlatma Metni</button></div>`);
      ov.querySelector(".hw-dlg").style.maxWidth = "680px";
    }

    // ---------- Telegram & KVKK durumu (öğretmen) ----------
    function linkScopeStudents() {
      if (!currentUser || currentUser.role !== "teacher") return [];
      if (currentUser.superAdmin) return state.students.slice();
      const mine = new Set(myTeachBranches());
      return state.students.filter(s => mine.has(s.branch) || lowerU(s.mentorUsername) === lowerU(currentUser.username));
    }

    function renderLinkStatusPanel() {
      const box = document.getElementById("linkStatusBox");
      if (!box || currentUser?.role !== "teacher") return;
      const links = (typeof tgState !== "undefined" && tgState.links) || [];
      const has = (u, r) => links.some(l => l.username === u && l.role === r && l.active !== false);
      const onlyMissing = Boolean(state.linkOnlyMissing);
      const br = state.linkBranch || "";
      let studs = linkScopeStudents().sort((a, b) => String(a.branch).localeCompare(String(b.branch), "tr", { numeric: true }) || String(a.name).localeCompare(String(b.name), "tr"));
      const branches = Array.from(new Set(studs.map(s => s.branch).filter(Boolean)));
      if (br) studs = studs.filter(s => s.branch === br);
      const rows = studs.map(s => ({ s, st: has(s.username, "student"), pt: has(s.username, "parent"), sk: consentRow(s.username, "student"), pk: consentRow(s.username, "parent") }));
      const miss = r => !r.st || !r.pt || !r.sk || !r.pk;
      const shown = onlyMissing ? rows.filter(miss) : rows;
      const cnt = k => rows.filter(r => r[k]).length;
      const ok = v => v ? `<span class="ls-ok">✔</span>` : `<span class="ls-no">✘</span>`;
      const kv = c => c ? `<span class="ls-ok" title="${escapeHtml(fmtDateTimeTr(c.accepted_at))}">✔</span>${c.photo_ok ? " 📷" : ""}` : `<span class="ls-no">✘</span>`;
      box.innerHTML = `
        <small style="color:var(--muted); display:block; margin-bottom:8px;">Hatırlatmaların ulaşması için öğrencinin ve velinin Telegram'a bağlı olması gerekir. 📷: ödev fotoğrafı için açık rıza verildi.${usingCloudData() ? "" : " (Yerel modda Telegram bağlantısı görünmez.)"}</small>
        <div class="ls-kpis">
          <span class="pill ${cnt("st") === rows.length ? "pill-green" : "pill-amber"}">Öğrenci bildirim ${cnt("st")}/${rows.length}</span>
          <span class="pill ${cnt("pt") === rows.length ? "pill-green" : "pill-amber"}">Veli bildirim ${cnt("pt")}/${rows.length}</span>
          <span class="pill ${cnt("sk") === rows.length ? "pill-green" : "pill-amber"}">Öğrenci KVKK ${cnt("sk")}/${rows.length}</span>
          <span class="pill ${cnt("pk") === rows.length ? "pill-green" : "pill-amber"}">Veli KVKK ${cnt("pk")}/${rows.length}</span>
        </div>
        <div class="row-actions" style="margin-top:6px;">
          ${branches.length > 1 ? `<select style="max-width:160px;" onchange="state.linkBranch=this.value; renderLinkStatusPanel();"><option value="">Tüm sınıflar</option>${branches.map(b => `<option ${b === br ? "selected" : ""}>${escapeHtml(b)}</option>`).join("")}</select>` : ""}
          <label style="display:flex; gap:6px; align-items:center; margin:0; font-weight:600;"><input type="checkbox" style="width:auto; min-height:0;" ${onlyMissing ? "checked" : ""} onchange="state.linkOnlyMissing=this.checked; renderLinkStatusPanel();" /> Yalnızca eksikler</label>
          <button type="button" class="chip-btn" onclick="copyLinkReminder()"><img class="si" src="img/si-kopyala.webp?v=4" alt="" /> Eksiklere hatırlatma metnini kopyala</button>
        </div>
        <div class="table-wrap"><table class="ls-table"><thead><tr><th>Öğrenci</th><th>Şube</th><th>Öğrenci bildirim<br/><small>Telegram / 📱</small></th><th>Veli bildirim<br/><small>Telegram / 📱</small></th><th>Öğrenci KVKK</th><th>Veli KVKK</th></tr></thead>
          <tbody>${shown.map(r => `<tr><td><b>${escapeHtml(r.s.name)}</b> <small style="color:var(--muted);">${escapeHtml(r.s.studentNo || "")}</small></td><td>${escapeHtml(r.s.branch || "")}</td><td>${ok(r.st)}</td><td>${ok(r.pt)}</td><td>${kv(r.sk)}</td><td>${kv(r.pk)}</td></tr>`).join("") || `<tr><td colspan="6" style="color:var(--muted);">${onlyMissing ? "Eksik yok 👏" : "Öğrenci yok."}</td></tr>`}</tbody>
        </table></div>`;
    }

    async function copyLinkReminder() {
      const links = (typeof tgState !== "undefined" && tgState.links) || [];
      const has = (u, r) => links.some(l => l.username === u && l.role === r && l.active !== false);
      const studs = linkScopeStudents().filter(s => !state.linkBranch || s.branch === state.linkBranch);
      const missParent = studs.filter(s => !has(s.username, "parent") || !consentRow(s.username, "parent"));
      if (!missParent.length) return showNotice("Tüm veliler bağlı ve onaylı 👏");
      const text = `Sayın veliler,\n\nÖğrencimizin ödev ve çalışma takibi için Ykp's Takip'e veli girişi yaparak (öğrenci numarası ve şifresiyle) KVKK onayını vermenizi ve "Telegram'a Bağlan" düğmesiyle bildirimleri açmanızı rica ederim. Böylece ödev hatırlatmaları ve öğretmen kontrolleri size anında ulaşır.\n\nAdres: ${location.origin + location.pathname}\n\nHenüz tamamlamayan öğrencilerimiz: ${missParent.map(s => s.name).join(", ")}\n\nTeşekkürler.`;
      try { await navigator.clipboard.writeText(text); showNotice(`📋 ${missParent.length} öğrenci için hatırlatma metni kopyalandı; WhatsApp grubuna yapıştırabilirsiniz.`); }
      catch (_) { hwDialog("📋 Hatırlatma metni", `<textarea style="width:100%; min-height:220px;">${escapeHtml(text)}</textarea>`); }
    }

    // ---------- Sistem durumu (Süper Admin) ----------
    function cronToTr(expr) {
      const m = String(expr || "").match(/^(\d+)\s+(\d+)\s+\*\s+\*\s+(\*|\d)$/);
      if (!m) return expr || "";
      const h = (Number(m[2]) + 3) % 24;
      const day = m[3] === "*" ? "her gün" : ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"][(Number(m[3]) + (Number(m[2]) + 3 >= 24 ? 1 : 0)) % 7];
      return `${day} ${String(h).padStart(2, "0")}:${String(m[1]).padStart(2, "0")}`;
    }

    async function renderSystemStatus() {
      const box = document.getElementById("systemStatusBox");
      if (!box || !currentUser?.superAdmin) return;
      if (!usingCloudData()) { box.innerHTML = `<div class="info-box" style="margin:0;">Sistem durumu güvenli girişte (Supabase) görünür.</div>`; return; }
      box.innerHTML = `<div style="color:var(--muted);">Durum okunuyor…</div>`;
      const { data, error } = await supaClient.rpc("admin_system_status");
      if (error) { box.innerHTML = `<div class="alert-box">Durum okunamadı: ${escapeHtml(error.message)}</div>`; return; }
      const d = data || {};
      const jobs = d.jobs || [];
      const bad = jobs.filter(j => j.status === "failed" || j.fails_7d > 0).length;
      const stale = j => j.last_start && (Date.now() - new Date(j.last_start).getTime()) > (String(j.schedule).match(/\*\s+\*\s+\d$/) ? 8 : 1.5) * 864e5;
      box.innerHTML = `
        <div class="ls-kpis">
          <span class="pill ${bad ? "pill-red" : "pill-green"}">${bad ? `${bad} işte hata var` : "Gece işleri sorunsuz ✔"}</span>
          <span class="pill ${d.bot_token_set && !d.bot_token_invalid ? "pill-green" : "pill-red"}" title="${d.telegram_last_ok ? "Son başarılı Telegram yanıtı: " + escapeHtml(fmtDateTimeTr(d.telegram_last_ok)) : ""}">Telegram bot anahtarı: ${!d.bot_token_set ? "YOK ✘" : (d.bot_token_invalid ? "GEÇERSİZ ✘ (Telegram reddediyor)" : "kayıtlı ve çalışıyor ✔")}</span>
          <span class="pill ${d.http_errors_24h ? "pill-amber" : "pill-green"}">Son 24 saat gönderim: ${d.http_24h ?? "?"} • hata: ${d.http_errors_24h ?? "?"}</span>
          <span class="pill ${d.last_backup && (Date.now() - new Date(d.last_backup).getTime()) < 8 * 864e5 ? "pill-green" : "pill-amber"}">Son yedek: ${d.last_backup ? escapeHtml(fmtDateTimeTr(d.last_backup)) : "yok"}</span>
        </div>
        ${d.bot_token_invalid ? `<div class="alert-box" style="margin:6px 0;">⚠️ Telegram bot anahtarı geçersiz: bildirimler gönderilemiyor ve "Telegram'a Bağlan" çalışmıyor. Aşağıdaki "Telegram bot anahtarını yenileme" adımlarıyla yeni anahtarı Vault'a girin.</div>` : ""}
        <div class="table-wrap"><table class="ls-table"><thead><tr><th>İş</th><th>Zaman (TSİ)</th><th>Son çalışma</th><th>Durum</th><th>7 gün hata</th></tr></thead>
          <tbody>${jobs.map(j => `<tr><td><b>${escapeHtml(CRON_LABELS[j.job] || j.job)}</b><br><small style="color:var(--muted);">${escapeHtml(j.job)}</small></td><td>${escapeHtml(cronToTr(j.schedule))}</td>
            <td>${j.last_start ? escapeHtml(fmtDateTimeTr(j.last_start)) : "<span style='color:var(--muted);'>henüz çalışmadı</span>"}${stale(j) ? ` <span class="pill pill-amber">gecikmiş</span>` : ""}</td>
            <td>${!j.active ? `<span class="pill">Kapalı</span>` : (j.status === "succeeded" ? `<span class="ls-ok">✔ başarılı</span>` : (j.status === "failed" ? `<span class="ls-no" title="${escapeHtml(j.message || "")}">✘ hata</span>` : `<span style="color:var(--muted);">${escapeHtml(j.status || "—")}</span>`))}</td>
            <td>${j.fails_7d ? `<span class="ls-no">${j.fails_7d}</span>` : "0"}</td></tr>`).join("")}</tbody></table></div>
        <div class="ss-grid">
          <div class="ss-card">
            <b>🧹 Ödev fotoğrafları</b>
            <div style="font-size:0.84rem; margin:4px 0;">Şu an ${d.photos ?? 0} fotoğraf kayıtlı. Son günü 60 günden eski ödevlerin fotoğrafları her gece 03:20'de otomatik silinir.</div>
            <button type="button" class="chip-btn" onclick="runPhotoCleanupNow()">🧹 Şimdi temizle</button>
          </div>
          <div class="ss-card">
            <b>🔑 Telegram bot anahtarını yenileme</b>
            <ol style="font-size:0.82rem; margin:4px 0 0; padding-left:18px;">
              <li>Telegram'da <b>@BotFather</b> ile sohbeti açın, <code>/revoke</code> yazın ve botunuzu seçin.</li>
              <li>BotFather yeni anahtarı verir; eski anahtar o anda geçersiz olur.</li>
              <li>Supabase panelinde <b>Vault</b> (Integrations › Vault) bölümünde <code>telegram_bot_token</code> kaydını yeni anahtarla güncelleyin.</li>
              <li>Bu sayfayı yenileyin: "bot anahtarı kayıtlı ✔" görünmeli. Gerekirse Telegram ayarlarından webhook'u yeniden kurun.</li>
            </ol>
            <small style="color:var(--muted);">Anahtarı kimseyle (sohbet, e-posta) paylaşmayın; sistem anahtarı hiçbir zaman ekranda göstermez.</small>
          </div>
        </div>
        <div class="row-actions"><button type="button" class="chip-btn" onclick="renderSystemStatus()"><img class="si" src="img/si-yenile.webp?v=4" alt="" /> Yenile</button></div>`;
    }

    async function runPhotoCleanupNow() {
      if (!currentUser?.superAdmin || !usingCloudData()) return;
      if (!await uiConfirm("Son günü 60 günden eski ödevlerin fotoğrafları şimdi silinsin mi? (Bu işlem her gece zaten otomatik yapılır.)")) return;
      const { data, error } = await supaClient.functions.invoke("photo-cleanup", { body: {} });
      if (error || data?.ok === false) return alert("Temizlik yapılamadı: " + (error?.message || data?.error || ""));
      showNotice(`🧹 ${data?.removed_files ?? 0} fotoğraf silindi (sınır: ${data?.cutoff}).`);
      renderSystemStatus();
    }

    // ---------- Yedek geri yükleme provası ----------
    async function runBackupRestoreTest(id) {
      if (!currentUser?.superAdmin || !usingCloudData()) return;
      showNotice("🧪 Prova yapılıyor…");
      const { data, error } = await supaClient.rpc("backup_restore_test", { p_id: id });
      if (error) return alert("Prova yapılamadı: " + error.message);
      const d = data || {};
      const ov = hwDialog("🧪 Geri yükleme provası", `
        <div class="pill ${d.ok ? "pill-green" : "pill-red"}" style="margin-bottom:8px;">${d.ok ? "✔ Yedek bugünkü sisteme sorunsuz geri yüklenebilir" : "✘ Sorun bulundu"}</div>
        <div style="font-size:0.82rem; color:var(--muted); margin-bottom:6px;">Yedek: ${escapeHtml(fmtDateTimeTr(d.created_at))}. Canlı verilere dokunulmadı; yedekteki her tablo bugünkü yapıya okunarak denendi.${d.message ? " " + escapeHtml(d.message) : ""}</div>
        <div class="table-wrap"><table class="ls-table"><thead><tr><th>Tablo</th><th>Yedekte</th><th>Şu an</th><th>Sonuç</th></tr></thead>
          <tbody>${(d.tables || []).map(t => `<tr><td>${escapeHtml(t.table)}</td><td>${t.backup ?? "—"}</td><td>${t.live ?? "—"}</td><td>${t.ok ? `<span class="ls-ok">✔</span>` : `<span class="ls-no" title="${escapeHtml(t.error || "")}">✘ ${escapeHtml(String(t.error || "").slice(0, 60))}</span>`}</td></tr>`).join("")}</tbody></table></div>`);
      ov.querySelector(".hw-dlg").style.maxWidth = "620px";
    }

    // =========================================================
    // SÜPER ADMİN: ÖĞRENCİ BİLGİ GÜNCELLEME (tekli + toplu)
    // =========================================================
    let stuListSel = new Set();
    const NEW_BRANCH = "__new__";

    function branchOptionsHtml(selected, withKeep = false) {
      const list = Array.from(new Set([...(state.branches || []), ...state.students.map(s => s.branch)].filter(Boolean)))
        .sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));
      return `${withKeep ? `<option value="">— değiştirme —</option>` : ""}${list.map(b => `<option value="${escapeHtml(b)}" ${b === selected ? "selected" : ""}>${escapeHtml(b)}</option>`).join("")}<option value="${NEW_BRANCH}">➕ Yeni şube…</option>`;
    }
    function mentorOptionsHtml(selected, withKeep = false) {
      return `${withKeep ? `<option value="">— değiştirme —</option>` : ""}${state.teachers.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"))
        .map(t => `<option value="${escapeHtml(t.username)}" ${lowerU(t.username) === lowerU(selected) ? "selected" : ""}>${escapeHtml(t.name)} (${escapeHtml(t.username)})</option>`).join("")}`;
    }
    function teacherName(u) { return (state.teachers.find(t => lowerU(t.username) === lowerU(u)) || {}).name || u || "—"; }

    async function ensureBranchExists(name) {
      if (!name) return;
      if (!state.branches.includes(name)) state.branches.push(name);
      if (usingCloudData()) {
        const { error } = await supaClient.from("branches").upsert({ name }, { onConflict: "name" });
        if (error) throw new Error("Şube eklenemedi: " + error.message);
      }
    }

    function openStudentInfoEditor(id) {
      if (!currentUser?.superAdmin) return alert("Öğrenci bilgilerini yalnızca Süper Admin güncelleyebilir.");
      const s = state.students.find(x => x.id === id);
      if (!s) return;
      document.getElementById("studentInfoEditor")?.remove();
      const box = document.createElement("div");
      box.id = "studentInfoEditor";
      box.className = "modal-backdrop";
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-label", "Öğrenci bilgisi düzenle");
      const trk = inferStudentTrack(s);
      box.innerHTML = `<div class="modal-card" style="max-width:640px;">
        <div class="section-head" style="margin-bottom:6px;"><h3 style="margin:0;">✏️ Öğrenci Bilgisi — ${escapeHtml(s.name)}</h3>
          <button type="button" onclick="document.getElementById('studentInfoEditor')?.remove()" aria-label="Kapat">✕</button></div>
        <div style="font-size:0.8rem; color:var(--muted); margin-bottom:8px;">Kullanıcı adı: <b>${escapeHtml(s.username || "-")}</b>${authState.active ? ` • ${s.hasAuth ? "🔒 Hesap aktif" : "Hesap açılmamış"}` : ""}</div>
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));">
          <div><label for="sieName">Ad Soyad</label><input id="sieName" value="${escapeHtml(s.name)}" maxlength="80" /></div>
          <div><label for="sieNo">Öğrenci No</label><input id="sieNo" value="${escapeHtml(s.studentNo || "")}" inputmode="numeric" maxlength="12" /></div>
          <div><label for="sieBranch">Sınıf / Şube</label><select id="sieBranch" onchange="document.getElementById('sieNewBranchWrap').classList.toggle('hidden', this.value !== '${NEW_BRANCH}'); sieRefreshSummary('${escapeHtml(s.id)}');">${branchOptionsHtml(s.branch)}</select></div>
          <div id="sieNewBranchWrap" class="hidden"><label for="sieNewBranch">Yeni şube adı</label><input id="sieNewBranch" placeholder="Örn: 8-C" maxlength="30" oninput="sieRefreshSummary('${escapeHtml(s.id)}')" /></div>
          <div><label for="sieGrade">Sınıf düzeyi</label><select id="sieGrade" onchange="const t = trackForGrade(this.value); const ts = document.getElementById('sieTrack'); if (t && ts) ts.value = t; document.getElementById('sieFieldWrap').classList.toggle('hidden', ts.value !== 'YKS'); sieRefreshSummary('${escapeHtml(s.id)}');">${gradeOptionsHtml(studentGrade(s))}</select></div>
          <div><label for="sieTrack">Kademe</label><select id="sieTrack" onchange="document.getElementById('sieFieldWrap').classList.toggle('hidden', this.value !== 'YKS'); sieRefreshSummary('${escapeHtml(s.id)}');">${trackOptionsHtml(trk)}</select></div>
          <div id="sieFieldWrap" class="${trk === "YKS" ? "" : "hidden"}"><label for="sieField">YKS Alanı</label><select id="sieField" onchange="sieRefreshSummary('${escapeHtml(s.id)}')">${[["SAY", "Sayısal"], ["EA", "Eşit Ağırlık"], ["SOZ", "Sözel"]].map(([f, l]) => `<option value="${f}" ${inferStudentFieldType(s) === f ? "selected" : ""}>${l}</option>`).join("")}</select></div>
          <div><label for="sieMentor">Mentör (rehber) öğretmen</label><select id="sieMentor" onchange="sieRefreshSummary('${escapeHtml(s.id)}')">${mentorOptionsHtml(s.mentorUsername)}</select></div>
        </div>
        <div id="sieSummary" class="sie-summary"></div>
        <small style="color:var(--muted); display:block; margin-top:6px;">Sınıf değişince öğrenci yeni sınıfın ödevlerini görür ve yeni sınıfın ders öğretmenlerine bağlanır; eski ödev geçmişi ve tüm kayıtları korunur. Mentör değişince öğrenciyi yeni mentör takip eder. Öğrenci numarası değişirse öğrenci ve veli yeni numarayla giriş yapar; şifre değişmez.</small>
        <div class="row-actions">
          <button type="button" class="primary" onclick="saveStudentInfo('${escapeHtml(s.id)}')"><img class="si" src="img/si-kaydet.webp?v=4" alt="" /> Kaydet</button>
          ${canTeacherEditStudent(s) ? `<button type="button" class="chip-btn" onclick="resetStudentPassword('${escapeHtml(s.id)}')">🔑 ${authState.active && !s.hasAuth ? "Hesap aç" : "Şifre sıfırla"}</button>` : ""}
          <button type="button" class="chip-btn" onclick="openStudentWeeklyReport('${escapeHtml(s.id)}')">📄 Rapor</button>
          <button type="button" onclick="document.getElementById('studentInfoEditor')?.remove()">Vazgeç</button>
        </div>
      </div>`;
      box.addEventListener("click", e => { if (e.target === box) box.remove(); });
      document.body.appendChild(box);
      sieRefreshSummary(s.id);
    }

    function sieReadForm() {
      const v = k => (document.getElementById(k)?.value || "").trim();
      const br = v("sieBranch") === NEW_BRANCH ? v("sieNewBranch") : v("sieBranch");
      const track = TRACKS.includes(v("sieTrack")) ? v("sieTrack") : "LGS";
      return { name: v("sieName"), no: v("sieNo"), branch: br, grade: Number(v("sieGrade")) || null, track, field: track === "YKS" ? (v("sieField") || "SAY") : "LGS", mentor: v("sieMentor") };
    }

    function sieChanges(s, f) {
      const ch = [];
      if (f.name !== s.name) ch.push(`Ad: ${s.name} → ${f.name}`);
      if (f.no !== String(s.studentNo || "")) ch.push(`No: ${s.studentNo || "-"} → ${f.no || "-"}`);
      if (f.branch !== s.branch) ch.push(`Şube: ${s.branch || "-"} → ${f.branch || "-"}`);
      if (f.grade && f.grade !== studentGrade(s)) ch.push(`Sınıf: ${gradeLabel(studentGrade(s))} → ${gradeLabel(f.grade)}`);
      if (f.track !== inferStudentTrack(s)) ch.push(`Kademe: ${trackShort(inferStudentTrack(s))} → ${trackShort(f.track)}`);
      if (f.track === "YKS" && f.field !== inferStudentFieldType(s)) ch.push(`Alan: ${inferStudentFieldType(s)} → ${f.field}`);
      if (lowerU(f.mentor) !== lowerU(s.mentorUsername)) ch.push(`Mentör: ${teacherName(s.mentorUsername)} → ${teacherName(f.mentor)}`);
      return ch;
    }

    function sieRefreshSummary(id) {
      const s = state.students.find(x => x.id === id);
      const el = document.getElementById("sieSummary");
      if (!s || !el) return;
      const ch = sieChanges(s, sieReadForm());
      el.innerHTML = ch.length ? `<b>Değişecek:</b> ${ch.map(escapeHtml).join(" • ")}` : `<span style="color:var(--muted);">Henüz değişiklik yok.</span>`;
    }

    async function saveStudentInfo(id) {
      if (!currentUser?.superAdmin) return;
      const s = state.students.find(x => x.id === id);
      if (!s) return;
      const f = sieReadForm();
      if (!f.name) return alert("Ad soyad boş olamaz.");
      if (!f.branch) return alert("Şube seçin ya da yeni şube adı yazın.");
      if (f.no && state.students.some(x => x.id !== id && String(x.studentNo) === f.no)) return alert("Bu öğrenci numarası başka bir öğrencide kayıtlı.");
      const ch = sieChanges(s, f);
      if (!ch.length) { document.getElementById("studentInfoEditor")?.remove(); return showNotice("Değişiklik yok."); }
      if (!await uiConfirm(`${s.name} için şu değişiklikler kaydedilsin mi?\n\n• ${ch.join("\n• ")}`)) return;
      const patch = { full_name: f.name, student_no: f.no, branch: f.branch, grade: f.grade, track: f.track, field_type: f.field, mentor_username: f.mentor };
      try {
        await ensureBranchExists(f.branch);
        if (usingCloudData()) {
          const { error } = await supaClient.from("profiles").update(patch).eq("username", s.username);
          if (error) throw new Error(error.message);
        }
      } catch (err) { return alert("Kaydedilemedi: " + (err.message || "")); }
      Object.assign(s, { name: f.name, studentNo: f.no, branch: f.branch, grade: f.grade, track: f.track, fieldType: f.field, mentorUsername: f.mentor });
      saveState();
      document.getElementById("studentInfoEditor")?.remove();
      populateTeacherSelectors();
      renderDashboard();
      showNotice(`✅ ${f.name}: ${ch.join(" • ")}`);
    }

    // ---------- Öğrenci listesi: arama, filtre, toplu değişiklik ----------
    function renderAdminStudentList() {
      const sList = document.getElementById("superAdminStudentList");
      if (!sList) return;
      const q = trLow(state.stuListQ || "");
      const brF = state.stuListBr || "";
      const allBr = Array.from(new Set(state.students.map(s => s.branch).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));
      const filtered = state.students
        .filter(s => state.activeTrackFilter === "ALL" || inferStudentTrack(s) === state.activeTrackFilter)
        .filter(s => !brF || s.branch === brF)
        .filter(s => !q || trLow(`${s.name} ${s.studentNo} ${s.username} ${s.mentorUsername}`).includes(q))
        .sort((a, b) => String(a.branch).localeCompare(String(b.branch), "tr", { numeric: true }) || String(a.name).localeCompare(String(b.name), "tr"));
      stuListSel = new Set([...stuListSel].filter(id => state.students.some(s => s.id === id)));
      const isSA = Boolean(currentUser?.superAdmin);
      const allOn = filtered.length && filtered.every(s => stuListSel.has(s.id));
      window.__stuListIds = filtered.map(s => s.id);
      sList.innerHTML = `
        <div class="grid" style="grid-template-columns: minmax(180px, 2fr) minmax(130px, 1fr); align-items:end; margin-bottom:8px;">
          <div><label for="stuListQ">Ara</label><input id="stuListQ" value="${escapeHtml(state.stuListQ || "")}" placeholder="Ad, numara, kullanıcı adı, mentör…" oninput="state.stuListQ=this.value; clearTimeout(window.__slq); window.__slq=setTimeout(() => { window.__slqFocus = true; renderAdminStudentList(); }, 250);" /></div>
          <div><label for="stuListBr">Şube</label><select id="stuListBr" onchange="state.stuListBr=this.value; renderAdminStudentList();"><option value="">Tüm şubeler</option>${allBr.map(b => `<option ${b === brF ? "selected" : ""}>${escapeHtml(b)}</option>`).join("")}</select></div>
        </div>
        ${isSA ? `<div class="bulk-bar ${stuListSel.size ? "on" : ""}">
          <b>${stuListSel.size ? `${stuListSel.size} öğrenci seçili` : "Toplu değişiklik için öğrenci seçin"}</b>
          <select id="bulkBranch" aria-label="Yeni şube" onchange="document.getElementById('bulkNewBranch').classList.toggle('hidden', this.value !== '${NEW_BRANCH}')">${branchOptionsHtml("", true)}</select>
          <input id="bulkNewBranch" class="hidden" placeholder="Yeni şube adı" maxlength="30" style="max-width:150px;" />
          <select id="bulkMentor" aria-label="Yeni mentör">${mentorOptionsHtml("", true)}</select>
          <select id="bulkGrade" aria-label="Yeni sınıf düzeyi"><option value="">— sınıf düzeyi değiştirme —</option>${gradeOptionsHtml(0)}</select>
          <select id="bulkTrack" aria-label="Yeni kademe"><option value="">— kademe değiştirme —</option><option value="ORTA">Ortaokul (5–7)</option><option value="LGS">LGS (8)</option><option value="LISE">Lise (9–11)</option><option value="YKS:SAY">YKS • Sayısal</option><option value="YKS:EA">YKS • Eşit Ağırlık</option><option value="YKS:SOZ">YKS • Sözel</option></select>
          <button type="button" class="primary" onclick="applyBulkStudentChange()" ${stuListSel.size ? "" : "disabled"}>Seçilenlere uygula</button>
          ${stuListSel.size ? `<button type="button" class="chip-btn" onclick="stuListSel.clear(); renderAdminStudentList();">Seçimi temizle</button>` : ""}
        </div>` : ""}
        <div class="table-wrap">
          <table>
            <thead><tr>${isSA ? `<th style="width:28px;"><input type="checkbox" aria-label="Tümünü seç" ${allOn ? "checked" : ""} onchange="toggleAllStu(this.checked)" style="width:auto; min-height:0;" /></th>` : ""}<th>Sınıf / Kademe</th><th>No</th><th>Ad Soyad</th><th>Şube</th><th>Mentör</th><th>${authState.active ? "Hesap" : "Şifre"}</th><th>İşlem</th></tr></thead>
            <tbody>
              ${filtered.map(s => {
                const trk = inferStudentTrack(s);
                const fld = trk === "YKS" ? ` ${inferStudentFieldType(s)}` : "";
                const canEdit = canTeacherEditStudent(s);
                const sid = escapeHtml(s.id);
                return `<tr class="${stuListSel.has(s.id) ? "row-sel" : ""}">
                  ${isSA ? `<td><input type="checkbox" aria-label="${escapeHtml(s.name)} seç" ${stuListSel.has(s.id) ? "checked" : ""} onchange="this.checked ? stuListSel.add('${sid}') : stuListSel.delete('${sid}'); renderAdminStudentList();" style="width:auto; min-height:0;" /></td>` : ""}
                  <td><span class="pill ${isYksFam(trk) ? "pill-purple" : "pill-blue"}">${escapeHtml(gradeLabel(studentGrade(s)))} • ${escapeHtml(trackShort(trk))}${escapeHtml(fld)}</span></td>
                  <td>${escapeHtml(s.studentNo || "-")}</td>
                  <td><strong>${escapeHtml(s.name)}</strong></td>
                  <td>${escapeHtml(s.branch)}</td>
                  <td>${escapeHtml(teacherName(s.mentorUsername))}</td>
                  <td>${authState.active ? (s.hasAuth ? '<span class="pill pill-green">🔒 Hesap aktif</span>' : '<span class="pill pill-amber">Hesap yok</span>') : `<code>${escapeHtml(s.password || "123")}</code>`}</td>
                  <td style="white-space:nowrap;">
                    ${isSA ? `<button type="button" class="link-btn" onclick="openStudentInfoEditor('${sid}')"><img class="si" src="img/si-duzenle.webp?v=4" alt="" /> Düzenle</button>` : ""}
                    ${canEdit ? `<button type="button" class="link-btn" onclick="resetStudentPassword('${sid}')">${authState.active && !s.hasAuth ? "Hesap Aç" : "Şifre Sıfırla"}</button>` : ""}
                    ${isSA ? `<button type="button" class="link-btn" onclick="openStudentWeeklyReport('${sid}')">📄 Rapor</button> <button type="button" class="danger" style="padding:5px 9px; min-height:30px;" onclick="deleteStudentAccount('${sid}')">Sil</button>` : ""}
                  </td>
                </tr>`;
              }).join("") || `<tr><td colspan="8" style="color:var(--muted);">Bu filtrede öğrenci yok.</td></tr>`}
            </tbody>
          </table>
        </div>
        <small style="color:var(--muted); display:block; margin-top:6px;">${filtered.length} öğrenci gösteriliyor. Yıl sonunda sınıf atlatmak için şubeyi filtreleyip "Tümünü seç" ve yeni şubeyi seçerek tek seferde taşıyabilirsiniz.</small>`;
      if (window.__slqFocus) { window.__slqFocus = false; const inp = document.getElementById("stuListQ"); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } }
    }

