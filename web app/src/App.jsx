import React, { useState, useEffect, useMemo, useRef } from "react";
import {
    Search,
    TrendingUp,
    Brain,
    Network,
    BarChart3,
    BookOpen,
    ExternalLink,
    Loader,
    Sparkles,
    AlertCircle,
} from "lucide-react";
import {
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

const App = () => {
    const [publications, setPublications] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [selectedYears, setSelectedYears] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [aiSummary, setAiSummary] = useState(null);
    const [searchResults, setSearchResults] = useState([]);
    const [error, setError] = useState(null);
    const [colorScheme, setColorScheme] = useState("default");
    const [contrast, setContrast] = useState("normal");
    const [ttsEnabled, setTtsEnabled] = useState(false);
    const [ttsLanguage, setTtsLanguage] = useState("en-US");
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [trendingTopics, setTrendingTopics] = useState([]);
    const [isLoadingTrends, setIsLoadingTrends] = useState(false);
    const [language, setLanguage] = useState("en");
    const [aiSuggestions, setAiSuggestions] = useState(null);
    const [translations, setTranslations] = useState(null);

    const resultsRef = useRef(null);
    const recognitionRef = useRef(null);

    // Color schemes for accessibility
    const colorSchemes = {
        default: {
            primary: "#2F5249",
            charts: [
                "#2F5249",
                "#426B5F",
                "#558475",
                "#699D8B",
                "#7DB6A1",
                "#91CFB7",
            ],
        },
        protanopia: {
            primary: "#0066CC",
            charts: [
                "#0066CC",
                "#3385D6",
                "#66A3E0",
                "#99C2EA",
                "#CCE0F4",
                "#E6F2FF",
            ],
        },
        deuteranopia: {
            primary: "#CC6600",
            charts: [
                "#CC6600",
                "#D98533",
                "#E6A366",
                "#F2C299",
                "#FFE0CC",
                "#FFF0E6",
            ],
        },
        tritanopia: {
            primary: "#CC0066",
            charts: [
                "#CC0066",
                "#D63385",
                "#E066A3",
                "#EA99C2",
                "#F4CCE0",
                "#FFE6F2",
            ],
        },
    };

    const PRIMARY = colorSchemes[colorScheme].primary;
    const CHART_COLORS = colorSchemes[colorScheme].charts;

    const languages = [
        { code: "en", flag: "🇺🇸", name: "English" },
        { code: "es", flag: "🇪🇸", name: "Español" },
        { code: "tl", flag: "🇵🇭", name: "Tagalog" },
    ];

    // Get translation helper
    const t = translations?.[language] || {};

    // Contrast settings
    const contrastStyles = {
        normal: { filter: "contrast(1)" },
        high: { filter: "contrast(1.5)" },
        higher: { filter: "contrast(2)" },
    };

    // Load translations
    useEffect(() => {
        const loadTranslations = async () => {
            try {
                const response = await fetch("/translations.json");
                const data = await response.json();
                setTranslations(data);
            } catch (err) {
                console.error("Error loading translations:", err);
                setTranslations({
                    en: {
                        heroTitle: "NASA Bioscience Publications Explorer",
                        publications: "publications",
                    },
                });
            }
        };
        loadTranslations();
    }, []);

    // Load JSON data
    useEffect(() => {
        const loadPublications = async () => {
            try {
                const response = await fetch("/608-publications.json");
                const jsonData = await response.json();

                const processedPubs = jsonData.map((row, index) => ({
                    id: index + 1,
                    title: row.Title?.trim() || "Untitled",
                    link: row.Link?.trim() || "",
                    year: extractYear(row.Title),
                    category: categorizePublication(row.Title),
                }));

                setPublications(processedPubs);
                setIsLoading(false);
                loadTrendingTopics(processedPubs);
            } catch (err) {
                console.error("Error loading publications:", err);
                setError(
                    "Failed to load publications. Please refresh the page."
                );
                setIsLoading(false);
            }
        };

        loadPublications();
    }, []);

    // Load trending topics using Gemini
    const loadTrendingTopics = async (pubs) => {
        setIsLoadingTrends(true);
        try {
            const sampleTitles = pubs
                .slice(0, 50)
                .map((p) => p.title)
                .join("\n");

            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${
                    import.meta.env.VITE_GEMINI_API_KEY
                }`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contents: [
                            {
                                parts: [
                                    {
                                        text: `Based on these NASA space biology publication titles, identify 5 trending research topics that are most relevant and frequently studied. Return ONLY the topic names, one per line, as short search queries (2-5 words each).

Sample titles:
${sampleTitles}

Return format (no numbering, no explanations):
topic 1
topic 2
topic 3
topic 4
topic 5`,
                                    },
                                ],
                            },
                        ],
                    }),
                }
            );

            const data = await response.json();
            if (
                data.candidates &&
                data.candidates[0]?.content?.parts?.[0]?.text
            ) {
                const topics = data.candidates[0].content.parts[0].text
                    .split("\n")
                    .map((t) => t.trim())
                    .filter((t) => t.length > 0 && !t.match(/^\d+[.)]/))
                    .slice(0, 5);
                setTrendingTopics(topics);
            }
        } catch (err) {
            console.error("Error loading trends:", err);
        }
        setIsLoadingTrends(false);
    };

    const extractYear = (title) => {
        if (!title) return 2020;
        const yearMatch = title.match(/\b(20\d{2})\b/);
        return yearMatch ? parseInt(yearMatch[1]) : 2020;
    };

    const categorizePublication = (title) => {
        if (!title) return "Other";
        const lower = title.toLowerCase();
        if (
            lower.includes("microb") ||
            lower.includes("bacteria") ||
            lower.includes("virus")
        )
            return "Microbiology";
        if (
            lower.includes("plant") ||
            lower.includes("seed") ||
            lower.includes("crop") ||
            lower.includes("photosynthe")
        )
            return "Plant Biology";
        if (
            lower.includes("human") ||
            lower.includes("muscle") ||
            lower.includes("bone") ||
            lower.includes("cardio") ||
            lower.includes("physio")
        )
            return "Human Physiology";
        if (
            lower.includes("radiation") ||
            lower.includes("cosmic ray") ||
            lower.includes("dose")
        )
            return "Radiation Biology";
        if (
            lower.includes("astrobio") ||
            lower.includes("extraterrestrial") ||
            lower.includes("mars") ||
            lower.includes("moon")
        )
            return "Astrobiology";
        if (
            lower.includes("cell") ||
            lower.includes("molecular") ||
            lower.includes("gene") ||
            lower.includes("dna")
        )
            return "Cellular Biology";
        return "Other";
    };

    const categories = [
        "Microbiology",
        "Plant Biology",
        "Human Physiology",
        "Radiation Biology",
        "Astrobiology",
        "Cellular Biology",
        "Other",
    ];

    const years = [
        2024,
        2023,
        2022,
        2021,
        2020,
        2019,
        2018,
        2017,
        2016,
        2015,
        2014,
        2013,
        2012,
        2011,
        2010,
    ];

    // Text-to-Speech functionality
    const speakText = (text) => {
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = ttsLanguage;
            utterance.rate = 0.9;
            utterance.onstart = () => setIsSpeaking(true);
            utterance.onend = () => setIsSpeaking(false);
            window.speechSynthesis.speak(utterance);
        }
    };

    const stopSpeaking = () => {
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
            setIsSpeaking(false);
        }
    };

    // Speech-to-Text functionality
    const startListening = () => {
        if (
            !("webkitSpeechRecognition" in window) &&
            !("SpeechRecognition" in window)
        ) {
            alert("Speech recognition is not supported in your browser.");
            return;
        }

        const SpeechRecognition =
            window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;

        recognition.lang = ttsLanguage;
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => {
            setIsListening(true);
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setSearchTerm(transcript);
            setIsListening(false);
        };

        recognition.onerror = (event) => {
            console.error("Speech recognition error:", event.error);
            setIsListening(false);
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        recognition.start();
    };

    // Handle language change
    const handleLanguageChange = (langCode) => {
        setLanguage(langCode);
        const langMap = {
            en: "en-US",
            es: "es-ES",
            tl: "tl-PH",
        };
        setTtsLanguage(langMap[langCode]);
        stopSpeaking();
    };

    // Auto-play TTS when AI summary is ready or language changes
    useEffect(() => {
        if (ttsEnabled && aiSummary && !isSearching) {
            const textToSpeak = aiSummary
                .replace(
                    /SUMMARY:|RELEVANT PUBLICATIONS:|KEY FINDINGS:|RELATED KEYWORDS:|RESUMEN:|PUBLICACIONES RELEVANTES:|HALLAZGOS CLAVE:|PALABRAS CLAVE RELACIONADAS:|BUOD:|MGA KAUGNAY NA PUBLIKASYON:|MGA PANGUNAHING NATUKLASAN:|MGA KAUGNAY NA KEYWORD:/gi,
                    ""
                )
                .replace(/[-•*]/g, "")
                .replace(/\n+/g, " ")
                .trim();
            setTimeout(() => speakText(textToSpeak), 500);
        }
    }, [aiSummary, ttsEnabled, language]);

    const handleCategoryToggle = (category) => {
        setSelectedCategories((prev) =>
            prev.includes(category)
                ? prev.filter((c) => c !== category)
                : [...prev, category]
        );
    };

    const handleYearToggle = (year) => {
        setSelectedYears((prev) =>
            prev.includes(year)
                ? prev.filter((y) => y !== year)
                : [...prev, year]
        );
    };

    const handleSearch = async () => {
        if (!searchTerm.trim()) {
            setError("Please enter a search query");
            return;
        }

        setIsSearching(true);
        setAiSummary(null);
        setAiSuggestions(null);
        setSearchResults([]);
        setError(null);

        setTimeout(() => {
            if (resultsRef.current) {
                resultsRef.current.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                });
            }
        }, 100);

        try {
            let filtered = publications.filter((pub) => {
                const matchesCategory =
                    selectedCategories.length === 0 ||
                    selectedCategories.includes(pub.category);
                const matchesYear =
                    selectedYears.length === 0 ||
                    selectedYears.includes(pub.year);
                return matchesCategory && matchesYear;
            });

            const pubTitles = filtered
                .slice(0, 100)
                .map((pub, i) => `${i + 1}. ${pub.title}`)
                .join("\n");

            // Language name mapping for Gemini AI prompt
            const languageMap = {
                en: "English",
                es: "Spanish",
                tl: "Tagalog",
            };
            const targetLanguage = languageMap[language];

            // Call Gemini AI for analysis
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${
                    import.meta.env.VITE_GEMINI_API_KEY
                }`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        contents: [
                            {
                                parts: [
                                    {
                                        text: `You are an expert NASA space biology research analyst. A user is searching for: "${searchTerm}"

CRITICAL INSTRUCTION: You MUST respond ENTIRELY in ${targetLanguage} language. Every single word you write (except the exact publication titles from the list) must be in ${targetLanguage}. This is mandatory.

Here are NASA Space Biology publication titles from our database:
${pubTitles}

Provide a comprehensive analysis in ${targetLanguage}:

1. Write a summary (3-4 sentences) in ${targetLanguage} about this research topic
2. List 5-10 relevant publication titles EXACTLY as shown in the list above (keep original titles)
3. Explain key findings (2-3 sentences) in ${targetLanguage}
4. Suggest related keywords (4-5 keywords) in ${targetLanguage}

Section headers to use based on language:
- English: "SUMMARY:", "RELEVANT PUBLICATIONS:", "KEY FINDINGS:", "RELATED KEYWORDS:"
- Spanish: "RESUMEN:", "PUBLICACIONES RELEVANTES:", "HALLAZGOS CLAVE:", "PALABRAS CLAVE RELACIONADAS:"
- Tagalog: "BUOD:", "MGA KAUGNAY NA PUBLIKASYON:", "MGA PANGUNAHING NATUKLASAN:", "MGA KAUGNAY NA KEYWORD:"

Format example:
[SECTION HEADER IN ${targetLanguage}]
[Your text in ${targetLanguage}]

[PUBLICATIONS HEADER IN ${targetLanguage}]
- [exact title from list]
- [exact title from list]

[NEXT SECTION HEADER IN ${targetLanguage}]
[Your text in ${targetLanguage}]

---SEPARATOR---

Now provide 3 innovative project suggestions. ALL TEXT must be in ${targetLanguage}:

Section header to use:
- English: "INNOVATIVE PROJECT SUGGESTIONS:"
- Spanish: "SUGERENCIAS DE PROYECTOS INNOVADORES:"
- Tagalog: "MGA MUNGKAHI NG MAKABAGONG PROYEKTO:"

Format (everything in ${targetLanguage}):
[HEADER IN ${targetLanguage}]

1. [Project title in ${targetLanguage}]: [2-3 sentence description in ${targetLanguage} about the project and how it addresses research gaps]
2. [Project title in ${targetLanguage}]: [2-3 sentence description in ${targetLanguage}]
3. [Project title in ${targetLanguage}]: [2-3 sentence description in ${targetLanguage}]

CRITICAL REMINDER: Everything except exact publication titles from the list must be written in ${targetLanguage}. No exceptions.`,
                                    },
                                ],
                            },
                        ],
                    }),
                }
            );

            const data = await response.json();
            if (
                data.candidates &&
                data.candidates[0]?.content?.parts?.[0]?.text
            ) {
                const aiResponse = data.candidates[0].content.parts[0].text;
                const [analysisSection, suggestionsSection] = aiResponse.split(
                    "---SEPARATOR---"
                );

                const pubSection = analysisSection.match(
                    /RELEVANT PUBLICATIONS:|PUBLICACIONES RELEVANTES:|MGA KAUGNAY NA PUBLIKASYON:([\s\S]*?)(?:KEY FINDINGS:|HALLAZGOS CLAVE:|MGA PANGUNAHING NATUKLASAN:|$)/i
                );
                let relevantPubs = [];

                if (pubSection && pubSection[1]) {
                    const titles = pubSection[1]
                        .split("\n")
                        .map((line) => line.replace(/^[-•*]\s*/, "").trim())
                        .filter((line) => line.length > 0);

                    titles.forEach((title) => {
                        const found = filtered.find(
                            (pub) =>
                                pub.title
                                    .toLowerCase()
                                    .includes(
                                        title.toLowerCase().substring(0, 30)
                                    ) ||
                                title
                                    .toLowerCase()
                                    .includes(
                                        pub.title.toLowerCase().substring(0, 30)
                                    )
                        );
                        if (found) relevantPubs.push(found);
                    });
                }

                if (relevantPubs.length === 0) {
                    const matching = filtered.filter((pub) =>
                        pub.title
                            .toLowerCase()
                            .includes(searchTerm.toLowerCase())
                    );
                    relevantPubs = matching.slice(0, 12);
                }

                setSearchResults(relevantPubs);
                setAiSummary(analysisSection.trim());

                if (suggestionsSection) {
                    setAiSuggestions(suggestionsSection.trim());
                }
            } else {
                throw new Error("No response from AI");
            }
        } catch (err) {
            console.error("Search error:", err);
            setError("Search failed. Showing basic results...");

            const matching = publications.filter((pub) =>
                pub.title.toLowerCase().includes(searchTerm.toLowerCase())
            );
            setSearchResults(matching.slice(0, 12));

            const fallbackMessages = {
                en:
                    "AI analysis temporarily unavailable. Showing publications matching your search terms.",
                es:
                    "Análisis de IA temporalmente no disponible. Mostrando publicaciones que coinciden con sus términos de búsqueda.",
                tl:
                    "Pansamantalang hindi available ang AI analysis. Ipinapakita ang mga publikasyong tumutugma sa iyong mga termino sa paghahanap.",
            };
            setAiSummary(fallbackMessages[language] || fallbackMessages.en);
        }

        setIsSearching(false);
    };

    const filteredPublications = useMemo(() => {
        return publications.filter((pub) => {
            const matchesCategory =
                selectedCategories.length === 0 ||
                selectedCategories.includes(pub.category);
            const matchesYear =
                selectedYears.length === 0 || selectedYears.includes(pub.year);
            return matchesCategory && matchesYear;
        });
    }, [publications, selectedCategories, selectedYears]);

    const categoryData = useMemo(() => {
        const counts = {};
        filteredPublications.forEach((pub) => {
            counts[pub.category] = (counts[pub.category] || 0) + 1;
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [filteredPublications]);

    const yearData = useMemo(() => {
        const counts = {};
        filteredPublications.forEach((pub) => {
            counts[pub.year] = (counts[pub.year] || 0) + 1;
        });
        return Object.entries(counts)
            .map(([year, count]) => ({ year: parseInt(year), count }))
            .sort((a, b) => a.year - b.year);
    }, [filteredPublications]);

    if (isLoading || !translations) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <Loader
                        className="w-12 h-12 animate-spin mx-auto mb-4"
                        style={{ color: PRIMARY }}
                    />
                    <p className="text-lg font-semibold text-gray-700">
                        Loading NASA Publications...
                    </p>
                    <p className="text-sm text-gray-500">
                        Reading {publications.length + 1 || 608} space biology
                        publications
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div
            className="min-h-screen bg-gray-50"
            style={contrastStyles[contrast]}
        >
            {/* Header */}
            <header className="bg-white border-b border-gray-200">
                <div className="container mx-auto px-4 py-6">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                        <div className="flex items-center gap-3">
                            <div
                                className="w-12 h-12 rounded-lg flex items-center justify-center"
                                style={{ backgroundColor: PRIMARY }}
                            >
                                <Brain className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-gray-900">
                                    Project BioSpace
                                </h1>
                                <p className="text-sm text-gray-600">
                                    NASA Knowledgebase •{" "}
                                    {publications.length + 1} {t.publications}
                                </p>
                            </div>
                        </div>

                        {/* Accessibility Controls */}
                        <div className="flex items-center gap-3 flex-wrap">
                            {/* Language Dropdown */}
                            <select
                                value={language}
                                onChange={(e) =>
                                    handleLanguageChange(e.target.value)
                                }
                                className="bg-white border-2 border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-gray-400"
                            >
                                {languages.map((lang) => (
                                    <option key={lang.code} value={lang.code}>
                                        {lang.flag} {lang.name}
                                    </option>
                                ))}
                            </select>

                            {/* Contrast Selector */}
                            <select
                                value={contrast}
                                onChange={(e) => setContrast(e.target.value)}
                                className="bg-white border-2 border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-gray-400"
                            >
                                <option value="normal">
                                    {t.normalContrast}
                                </option>
                                <option value="high">{t.highContrast}</option>
                                <option value="higher">
                                    {t.higherContrast}
                                </option>
                            </select>

                            {/* Color Scheme Selector */}
                            <select
                                value={colorScheme}
                                onChange={(e) => setColorScheme(e.target.value)}
                                className="bg-white border-2 border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-gray-400"
                            >
                                <option value="default">
                                    {t.defaultColors}
                                </option>
                                <option value="protanopia">
                                    Protanopia Safe
                                </option>
                                <option value="deuteranopia">
                                    Deuteranopia Safe
                                </option>
                                <option value="tritanopia">
                                    Tritanopia Safe
                                </option>
                            </select>

                            <button
                                onClick={() => {
                                    setTtsEnabled(!ttsEnabled);
                                    if (ttsEnabled) stopSpeaking();
                                }}
                                className="px-4 py-2 bg-white border-2 border-gray-200 hover:border-gray-300 rounded-lg flex items-center gap-2 text-sm font-medium transition-all"
                            >
                                <svg
                                    className="w-4 h-4"
                                    fill="currentColor"
                                    viewBox="0 0 20 20"
                                >
                                    <path d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM12.293 7.293a1 1 0 011.414 0L15 8.586l1.293-1.293a1 1 0 111.414 1.414L16.414 10l1.293 1.293a1 1 0 01-1.414 1.414L15 11.414l-1.293 1.293a1 1 0 01-1.414-1.414L13.586 10l-1.293-1.293a1 1 0 010-1.414z" />
                                </svg>
                                {ttsEnabled ? "TTS On" : "TTS Off"}
                            </button>

                            {isSpeaking && (
                                <button
                                    onClick={stopSpeaking}
                                    className="px-4 py-2 rounded-lg font-medium text-white hover:opacity-90 transition-all flex items-center gap-2"
                                    style={{ backgroundColor: PRIMARY }}
                                >
                                    <svg
                                        className="w-4 h-4 animate-pulse"
                                        fill="currentColor"
                                        viewBox="0 0 20 20"
                                    >
                                        <path
                                            fillRule="evenodd"
                                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                    {t.stopSpeaking}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            {/* Hero Search Section */}
            <div className="py-12" style={{ backgroundColor: PRIMARY }}>
                <div className="container mx-auto px-4">
                    <div className="max-w-4xl mx-auto text-center mb-8">
                        <h2 className="text-4xl font-bold text-white mb-3">
                            {t.heroTitle}
                        </h2>
                        <p className="text-white/90 text-lg">
                            {t.heroSubtitle} {publications.length + 1}{" "}
                            {t.heroSubtitle2}
                        </p>
                    </div>

                    {/* Large Search Bar */}
                    <div className="max-w-5xl mx-auto">
                        <div className="bg-white rounded-2xl shadow-2xl p-8">
                            <div className="flex gap-3 mb-6">
                                <div className="flex-1 relative">
                                    <Search className="absolute left-5 top-1/2 transform -translate-y-1/2 w-6 h-6 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder={t.searchPlaceholder}
                                        value={searchTerm}
                                        onChange={(e) =>
                                            setSearchTerm(e.target.value)
                                        }
                                        onKeyPress={(e) =>
                                            e.key === "Enter" && handleSearch()
                                        }
                                        className="w-full bg-gray-50 border-2 border-gray-200 rounded-xl pl-14 pr-6 py-5 text-lg focus:outline-none focus:border-gray-400 focus:bg-white transition-all"
                                    />
                                </div>

                                {ttsEnabled && (
                                    <button
                                        onClick={startListening}
                                        disabled={isListening}
                                        className="px-6 py-5 rounded-xl font-semibold text-white hover:opacity-90 transition-all flex items-center gap-2 text-lg disabled:opacity-50"
                                        style={{ backgroundColor: PRIMARY }}
                                    >
                                        {isListening ? (
                                            <>
                                                <svg
                                                    className="w-6 h-6 animate-pulse"
                                                    fill="currentColor"
                                                    viewBox="0 0 20 20"
                                                >
                                                    <path
                                                        fillRule="evenodd"
                                                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
                                                        clipRule="evenodd"
                                                    />
                                                </svg>
                                                {t.listening}
                                            </>
                                        ) : (
                                            <>
                                                <svg
                                                    className="w-6 h-6"
                                                    fill="currentColor"
                                                    viewBox="0 0 20 20"
                                                >
                                                    <path
                                                        fillRule="evenodd"
                                                        d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z"
                                                        clipRule="evenodd"
                                                    />
                                                </svg>
                                                {t.speak}
                                            </>
                                        )}
                                    </button>
                                )}

                                <button
                                    onClick={handleSearch}
                                    disabled={isSearching}
                                    className="px-8 py-5 rounded-xl font-semibold text-white hover:opacity-90 transition-all flex items-center gap-2 text-lg disabled:opacity-50"
                                    style={{ backgroundColor: PRIMARY }}
                                >
                                    {isSearching ? (
                                        <>
                                            <Loader className="w-5 h-5 animate-spin" />
                                            {t.searching}
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles className="w-5 h-5" />
                                            {t.aiSearch}
                                        </>
                                    )}
                                </button>
                            </div>

                            {error && (
                                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
                                    <AlertCircle className="w-5 h-5" />
                                    <span>{error}</span>
                                </div>
                            )}

                            {/* Filters Row */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                                        {t.categories}
                                    </label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {categories.map((category) => (
                                            <button
                                                key={category}
                                                onClick={() =>
                                                    handleCategoryToggle(
                                                        category
                                                    )
                                                }
                                                className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-all border-2 ${
                                                    selectedCategories.includes(
                                                        category
                                                    )
                                                        ? "text-white border-transparent"
                                                        : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
                                                }`}
                                                style={
                                                    selectedCategories.includes(
                                                        category
                                                    )
                                                        ? {
                                                              backgroundColor: PRIMARY,
                                                          }
                                                        : {}
                                                }
                                            >
                                                {category}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                                        {t.years}
                                    </label>
                                    <div className="grid grid-cols-5 gap-2">
                                        {years.map((year) => (
                                            <button
                                                key={year}
                                                onClick={() =>
                                                    handleYearToggle(year)
                                                }
                                                className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-all border-2 ${
                                                    selectedYears.includes(year)
                                                        ? "text-white border-transparent"
                                                        : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
                                                }`}
                                                style={
                                                    selectedYears.includes(year)
                                                        ? {
                                                              backgroundColor: PRIMARY,
                                                          }
                                                        : {}
                                                }
                                            >
                                                {year}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Trending Topics */}
                            <div className="mt-6 pt-6 border-t border-gray-200">
                                <div className="flex items-center gap-2 mb-3">
                                    <TrendingUp className="w-4 h-4 text-gray-600" />
                                    <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                                        {t.trending}
                                    </p>
                                    {isLoadingTrends && (
                                        <Loader className="w-3 h-3 animate-spin text-gray-400" />
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {trendingTopics.length > 0 ? (
                                        trendingTopics.map((topic, i) => (
                                            <button
                                                key={i}
                                                onClick={() => {
                                                    setSearchTerm(topic);
                                                    handleSearch();
                                                }}
                                                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-all flex items-center gap-2"
                                                style={{
                                                    borderLeft: `3px solid ${PRIMARY}`,
                                                }}
                                            >
                                                <TrendingUp className="w-3 h-3" />
                                                {topic}
                                            </button>
                                        ))
                                    ) : (
                                        <p className="text-sm text-gray-500">
                                            {t.loadingTrends}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Results Section */}
            <div ref={resultsRef} className="container mx-auto px-4 py-8">
                {isSearching && (
                    <div className="max-w-5xl mx-auto mb-8">
                        <div className="bg-white border-2 border-gray-200 rounded-xl p-12 text-center">
                            <Loader
                                className="w-12 h-12 animate-spin mx-auto mb-4"
                                style={{ color: PRIMARY }}
                            />
                            <h3 className="text-xl font-bold text-gray-900 mb-2">
                                {t.analyzing}
                            </h3>
                            <p className="text-gray-600">
                                {t.searchingThrough} {publications.length + 1}{" "}
                                NASA {t.publications}
                            </p>
                        </div>
                    </div>
                )}

                {/* Knowledge Graph */}
                {searchResults.length > 0 && !isSearching && (
                    <div className="max-w-7xl mx-auto mb-8">
                        <div className="bg-white border-2 border-gray-200 rounded-xl p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <Network
                                    className="w-6 h-6"
                                    style={{ color: PRIMARY }}
                                />
                                <div>
                                    <h3 className="text-xl font-bold text-gray-900">
                                        {t.knowledgeGraph}
                                    </h3>
                                    <p className="text-sm text-gray-600">
                                        {t.graphSubtitle}
                                    </p>
                                </div>
                            </div>

                            <div className="bg-gray-50 rounded-lg p-8 min-h-[500px] flex items-center justify-center relative overflow-hidden">
                                <svg
                                    width="100%"
                                    height="500"
                                    viewBox="0 0 1000 500"
                                >
                                    <circle
                                        cx="500"
                                        cy="250"
                                        r="50"
                                        fill={PRIMARY}
                                        opacity="0.9"
                                    />
                                    <text
                                        x="500"
                                        y="255"
                                        textAnchor="middle"
                                        fill="white"
                                        fontSize="14"
                                        fontWeight="bold"
                                    >
                                        Search
                                    </text>

                                    {searchResults.slice(0, 8).map((pub, i) => {
                                        const angle =
                                            (i * 2 * Math.PI) /
                                            Math.min(searchResults.length, 8);
                                        const radius = 200;
                                        const x =
                                            500 + radius * Math.cos(angle);
                                        const y =
                                            250 + radius * Math.sin(angle);
                                        const color =
                                            CHART_COLORS[
                                                i % CHART_COLORS.length
                                            ];

                                        const truncatedTitle =
                                            pub.title.length > 40
                                                ? pub.title.substring(0, 40) +
                                                  "..."
                                                : pub.title;

                                        return (
                                            <g key={pub.id}>
                                                <line
                                                    x1="500"
                                                    y1="250"
                                                    x2={x}
                                                    y2={y}
                                                    stroke={color}
                                                    strokeWidth="3"
                                                    opacity="0.7"
                                                />
                                                <circle
                                                    cx={x}
                                                    cy={y}
                                                    r="45"
                                                    fill={color}
                                                    opacity="0.9"
                                                />
                                                <text
                                                    x={x}
                                                    y={y - 5}
                                                    textAnchor="middle"
                                                    fill="white"
                                                    fontSize="10"
                                                    fontWeight="bold"
                                                >
                                                    {pub.category.split(" ")[0]}
                                                </text>
                                                <text
                                                    x={x}
                                                    y={y + 8}
                                                    textAnchor="middle"
                                                    fill="white"
                                                    fontSize="8"
                                                >
                                                    {pub.year}
                                                </text>

                                                <text
                                                    x={x}
                                                    y={y + radius * 0.35}
                                                    textAnchor="middle"
                                                    fill="#374151"
                                                    fontSize="9"
                                                    fontWeight="500"
                                                >
                                                    {truncatedTitle
                                                        .split(" ")
                                                        .reduce(
                                                            (acc, word) => {
                                                                const lineLength = 25;
                                                                const currentLine =
                                                                    acc[
                                                                        acc.length -
                                                                            1
                                                                    ] || "";
                                                                if (
                                                                    (
                                                                        currentLine +
                                                                        " " +
                                                                        word
                                                                    ).length <=
                                                                    lineLength
                                                                ) {
                                                                    acc[
                                                                        acc.length -
                                                                            1
                                                                    ] = currentLine
                                                                        ? currentLine +
                                                                          " " +
                                                                          word
                                                                        : word;
                                                                } else {
                                                                    acc.push(
                                                                        word
                                                                    );
                                                                }
                                                                return acc;
                                                            },
                                                            [""]
                                                        )
                                                        .slice(0, 2)
                                                        .map(
                                                            (line, lineIdx) => (
                                                                <tspan
                                                                    key={
                                                                        lineIdx
                                                                    }
                                                                    x={x}
                                                                    dy={
                                                                        lineIdx ===
                                                                        0
                                                                            ? 0
                                                                            : 12
                                                                    }
                                                                >
                                                                    {line}
                                                                </tspan>
                                                            )
                                                        )}
                                                </text>

                                                {i > 0 &&
                                                    i % 2 === 0 &&
                                                    searchResults[i - 1] && (
                                                        <line
                                                            x1={x}
                                                            y1={y}
                                                            x2={
                                                                500 +
                                                                radius *
                                                                    Math.cos(
                                                                        ((i -
                                                                            1) *
                                                                            2 *
                                                                            Math.PI) /
                                                                            Math.min(
                                                                                searchResults.length,
                                                                                8
                                                                            )
                                                                    )
                                                            }
                                                            y2={
                                                                250 +
                                                                radius *
                                                                    Math.sin(
                                                                        ((i -
                                                                            1) *
                                                                            2 *
                                                                            Math.PI) /
                                                                            Math.min(
                                                                                searchResults.length,
                                                                                8
                                                                            )
                                                                    )
                                                            }
                                                            stroke={color}
                                                            strokeWidth="2"
                                                            strokeDasharray="5 5"
                                                            opacity="0.5"
                                                        />
                                                    )}
                                            </g>
                                        );
                                    })}
                                </svg>

                                <div className="absolute bottom-4 right-4 bg-white border border-gray-200 rounded-lg p-3 text-xs">
                                    <p className="font-semibold mb-2 text-gray-700">
                                        {t.graphLegend}
                                    </p>
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <div
                                                className="w-3 h-3 rounded-full"
                                                style={{
                                                    backgroundColor: PRIMARY,
                                                }}
                                            ></div>
                                            <span className="text-gray-600">
                                                {t.searchQuery}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-3 h-3 rounded-full bg-gray-400"></div>
                                            <span className="text-gray-600">
                                                {t.publications}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-0.5 bg-gray-400"></div>
                                            <span className="text-gray-600">
                                                {t.directRelation}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-0.5 bg-gray-300 border-dashed border-t"></div>
                                            <span className="text-gray-600">
                                                {t.crossReference}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <p className="text-sm text-gray-500 mt-4 text-center">
                                {t.graphDescription}
                            </p>
                        </div>
                    </div>
                )}

                {/* AI Summary Section */}
                {aiSummary && !isSearching && (
                    <div className="max-w-5xl mx-auto mb-8">
                        <div className="bg-white border-2 border-gray-200 rounded-xl p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <div
                                    className="w-10 h-10 rounded-lg flex items-center justify-center"
                                    style={{ backgroundColor: PRIMARY }}
                                >
                                    <Sparkles className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900">
                                        {t.aiAnalysis}
                                    </h3>
                                    <p className="text-sm text-gray-600">
                                        {t.poweredBy}
                                        {isSpeaking && ttsEnabled && (
                                            <span
                                                className="ml-2 text-xs px-2 py-0.5 rounded-full"
                                                style={{
                                                    backgroundColor:
                                                        PRIMARY + "20",
                                                    color: PRIMARY,
                                                }}
                                            >
                                                🔊 {t.playing}
                                            </span>
                                        )}
                                    </p>
                                </div>
                            </div>
                            <div className="prose prose-sm max-w-none text-gray-700">
                                {aiSummary.split("\n").map((line, index) => {
                                    if (line.trim().match(/^[-•*]\s+/)) {
                                        const titleText = line
                                            .replace(/^[-•*]\s+/, "")
                                            .trim();
                                        const matchedPub = searchResults.find(
                                            (pub) =>
                                                pub.title
                                                    .toLowerCase()
                                                    .includes(
                                                        titleText
                                                            .toLowerCase()
                                                            .substring(0, 30)
                                                    ) ||
                                                titleText
                                                    .toLowerCase()
                                                    .includes(
                                                        pub.title
                                                            .toLowerCase()
                                                            .substring(0, 30)
                                                    )
                                        );

                                        if (matchedPub) {
                                            return (
                                                <div
                                                    key={index}
                                                    className="mb-2"
                                                >
                                                    <a
                                                        href={matchedPub.link}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex items-start gap-2 p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors group"
                                                    >
                                                        <span className="text-gray-400 mt-0.5">
                                                            •
                                                        </span>
                                                        <div className="flex-1">
                                                            <span className="text-gray-900 group-hover:underline font-medium">
                                                                {
                                                                    matchedPub.title
                                                                }
                                                            </span>
                                                            <div className="flex items-center gap-2 mt-1">
                                                                <span className="text-xs px-2 py-0.5 bg-white border border-gray-200 rounded text-gray-600">
                                                                    {
                                                                        matchedPub.category
                                                                    }
                                                                </span>
                                                                <span className="text-xs text-gray-500">
                                                                    {
                                                                        matchedPub.year
                                                                    }
                                                                </span>
                                                                <ExternalLink className="w-3 h-3 text-gray-400 ml-auto" />
                                                            </div>
                                                        </div>
                                                    </a>
                                                </div>
                                            );
                                        }
                                        return (
                                            <p key={index} className="mb-2">
                                                {line}
                                            </p>
                                        );
                                    }
                                    return line ? (
                                        <p key={index} className="mb-2">
                                            {line}
                                        </p>
                                    ) : (
                                        <br key={index} />
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {/* AI Innovative Project Suggestions */}
                {aiSuggestions && !isSearching && (
                    <div className="max-w-5xl mx-auto mb-8">
                        <div className="bg-gradient-to-br from-purple-50 to-blue-50 border-2 border-purple-200 rounded-xl p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-br from-purple-500 to-blue-500">
                                    <Brain className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900">
                                        {t.innovativeSolutions}
                                    </h3>
                                    <p className="text-sm text-gray-600">
                                        {t.researchGaps}
                                    </p>
                                </div>
                            </div>
                            <div className="prose prose-sm max-w-none text-gray-700">
                                {aiSuggestions
                                    .split("\n")
                                    .map((line, index) => {
                                        if (line.trim().match(/^\d+\./)) {
                                            return (
                                                <div
                                                    key={index}
                                                    className="mb-4 p-4 bg-white rounded-lg border border-purple-200"
                                                >
                                                    <p className="font-semibold text-purple-700 mb-2">
                                                        {line}
                                                    </p>
                                                </div>
                                            );
                                        }
                                        return line ? (
                                            <p key={index} className="mb-2">
                                                {line}
                                            </p>
                                        ) : (
                                            <br key={index} />
                                        );
                                    })}
                            </div>
                        </div>
                    </div>
                )}

                {/* Search Results */}
                {searchResults.length > 0 && !isSearching && (
                    <div className="max-w-7xl mx-auto mb-8">
                        <h3 className="text-2xl font-bold text-gray-900 mb-6">
                            {t.searchResults} ({searchResults.length} {t.found})
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {searchResults.map((pub) => (
                                <div
                                    key={pub.id}
                                    className="bg-white border-2 border-gray-200 rounded-xl p-5 hover:border-gray-300 transition-all"
                                >
                                    <div className="mb-4">
                                        <span className="inline-block px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-semibold mb-3">
                                            {pub.category}
                                        </span>
                                        <h4 className="font-bold text-gray-900 text-sm mb-2 line-clamp-3">
                                            {pub.title}
                                        </h4>
                                    </div>

                                    <div className="flex items-center gap-2 text-xs text-gray-500 mb-4">
                                        <span>Year: {pub.year}</span>
                                        <span>•</span>
                                        <span>ID: {pub.id}</span>
                                    </div>

                                    <a
                                        href={pub.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-full px-4 py-2.5 text-white rounded-lg text-sm font-medium hover:opacity-90 transition-all flex items-center justify-center gap-2"
                                        style={{ backgroundColor: PRIMARY }}
                                    >
                                        <ExternalLink className="w-4 h-4" />
                                        {t.viewPublication}
                                    </a>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Dashboard Overview */}
                {!isSearching && !aiSummary && (
                    <div className="max-w-7xl mx-auto">
                        <h3 className="text-2xl font-bold text-gray-900 mb-6">
                            {t.overview}
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                            <div className="bg-white border-2 border-gray-200 rounded-xl p-6">
                                <div className="flex items-center gap-3 mb-2">
                                    <BookOpen className="w-5 h-5 text-gray-400" />
                                    <h4 className="text-sm font-semibold text-gray-600">
                                        {t.totalPublications}
                                    </h4>
                                </div>
                                <p className="text-3xl font-bold text-gray-900">
                                    {publications.length
                                        ? publications.length + 1
                                        : publications.length}
                                </p>
                            </div>

                            <div className="bg-white border-2 border-gray-200 rounded-xl p-6">
                                <div className="flex items-center gap-3 mb-2">
                                    <Network className="w-5 h-5 text-gray-400" />
                                    <h4 className="text-sm font-semibold text-gray-600">
                                        {t.statsCategories}
                                    </h4>
                                </div>
                                <p className="text-3xl font-bold text-gray-900">
                                    {categoryData.length}
                                </p>
                            </div>

                            <div className="bg-white border-2 border-gray-200 rounded-xl p-6">
                                <div className="flex items-center gap-3 mb-2">
                                    <BarChart3 className="w-5 h-5 text-gray-400" />
                                    <h4 className="text-sm font-semibold text-gray-600">
                                        {t.yearsCovered}
                                    </h4>
                                </div>
                                <p className="text-3xl font-bold text-gray-900">
                                    {yearData.length}
                                </p>
                            </div>

                            <div className="bg-white border-2 border-gray-200 rounded-xl p-6">
                                <div className="flex items-center gap-3 mb-2">
                                    <TrendingUp className="w-5 h-5 text-gray-400" />
                                    <h4 className="text-sm font-semibold text-gray-600">
                                        {t.filteredResults}
                                    </h4>
                                </div>
                                <p className="text-3xl font-bold text-gray-900">
                                    {filteredPublications.length
                                        ? filteredPublications.length + 1
                                        : filteredPublications.length}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="bg-white border-2 border-gray-200 rounded-xl p-6">
                                <h4 className="text-lg font-semibold text-gray-900 mb-4">
                                    {t.publicationsByCategory}
                                </h4>
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        <Pie
                                            data={categoryData}
                                            cx="50%"
                                            cy="50%"
                                            labelLine={false}
                                            label={({ name, percent }) =>
                                                `${name.split(" ")[0]}: ${(
                                                    percent * 100
                                                ).toFixed(0)}%`
                                            }
                                            outerRadius={100}
                                            fill="#8884d8"
                                            dataKey="value"
                                        >
                                            {categoryData.map(
                                                (entry, index) => (
                                                    <Cell
                                                        key={`cell-${index}`}
                                                        fill={
                                                            CHART_COLORS[
                                                                index %
                                                                    CHART_COLORS.length
                                                            ]
                                                        }
                                                    />
                                                )
                                            )}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>

                            <div className="bg-white border-2 border-gray-200 rounded-xl p-6">
                                <h4 className="text-lg font-semibold text-gray-900 mb-4">
                                    {t.publicationsOverTime}
                                </h4>
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={yearData}>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="#e5e7eb"
                                        />
                                        <XAxis
                                            dataKey="year"
                                            stroke="#6b7280"
                                        />
                                        <YAxis stroke="#6b7280" />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: "white",
                                                border: "1px solid #e5e7eb",
                                            }}
                                        />
                                        <Bar
                                            dataKey="count"
                                            fill={PRIMARY}
                                            radius={[8, 8, 0, 0]}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default App;
