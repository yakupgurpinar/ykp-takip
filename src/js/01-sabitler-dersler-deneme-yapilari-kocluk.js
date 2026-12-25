    // =========================================================
    // SABİTLER: Dersler, Deneme Yapıları, Koçluk Şablonları
    // =========================================================
    //@@prod
    const DEFAULT_SUPABASE_URL = "https://ttrindzvjrwmypjttlyg.supabase.co";
    const DEFAULT_SUPABASE_KEY = "sb_publishable_s7zZ0dM6GgHPV6acO7Kiiw_mflTAPXI";
    //@@end
    //@@demo
    const DEFAULT_SUPABASE_URL = ""; // DEMO: gerçek veritabanına bağlanmaz
    const DEFAULT_SUPABASE_KEY = "";
    //@@end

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
    //@@prod
    const STORAGE_KEY = "lgs_yks_yakup_live_v8";
    //@@end
    //@@demo
    const STORAGE_KEY = "lgs_yks_demo_v1";
    //@@end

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
      box.innerHTML = `<strong><img class="si" src="img/si-takvim.webp?v=8" alt="" /> Bugün tekrar zamanı gelen ${due.length} yanlışın var</strong>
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
          <button type="button" class="chip-btn" onclick="copyLastWeekPlan('${scope}','${escapeHtml(stu.id)}')"><img class="si" src="img/si-kopyala.webp?v=8" alt="" /> Geçen haftayı kopyala</button>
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
          <button type="button" class="primary" onclick="printParentMeetingReport()"><img class="si" src="img/si-yazdir.webp?v=8" alt="" /> Yazdır / PDF olarak kaydet</button>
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
