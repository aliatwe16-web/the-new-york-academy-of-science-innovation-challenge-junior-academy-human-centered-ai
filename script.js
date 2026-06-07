// PromptPilot - AI Learning & Feedback Platform
// Clean modular vanilla JS with simulated AI analysis, local history, progress tracking,
// dark mode, rating interaction, keyboard shortcuts, and toast notifications.

const appState = {
    theme: localStorage.getItem("promptpilot-theme") || "light",
    history: JSON.parse(localStorage.getItem("promptpilot-history")) || [],
    skillScore: Number(localStorage.getItem("promptpilot-skill-score")) || 18,
    currentFeedback: null,
    analysesCount: Number(localStorage.getItem("promptpilot-analyses-count")) || 0,
    selectedCategory: "prompt-writing",
    loading: false
};

const elements = {
    body: document.body,
    themeToggle: document.getElementById("themeToggle"),
    categorySelect: document.getElementById("categorySelect"),
    userInput: document.getElementById("userInput"),
    analyzeBtn: document.getElementById("analyzeBtn"),
    clearBtn: document.getElementById("clearBtn"),
    clearHistoryBtn: document.getElementById("clearHistoryBtn"),
    charCount: document.getElementById("charCount"),
    qualityHint: document.getElementById("qualityHint"),
    loadingState: document.getElementById("loadingState"),
    feedbackContent: document.getElementById("feedbackContent"),
    emptyFeedback: document.getElementById("emptyFeedback"),
    feedbackStatus: document.getElementById("feedbackStatus"),
    strengthsList: document.getElementById("strengthsList"),
    weaknessesList: document.getElementById("weaknessesList"),
    suggestionsList: document.getElementById("suggestionsList"),
    improvedVersion: document.getElementById("improvedVersion"),
    scoreValue: document.getElementById("scoreValue"),
    scoreDescription: document.getElementById("scoreDescription"),
    progressFill: document.getElementById("progressFill"),
    skillBadge: document.getElementById("skillBadge"),
    historyList: document.getElementById("historyList"),
    historyEmpty: document.getElementById("historyEmpty"),
    toastContainer: document.getElementById("toastContainer"),
    copyImprovedBtn: document.getElementById("copyImprovedBtn"),
    heroAnalyses: document.getElementById("heroAnalyses"),
    heroSkillLevel: document.getElementById("heroSkillLevel"),
    heroCategory: document.getElementById("heroCategory"),
    ratingButtons: document.querySelectorAll(".rating-btn"),
    revealItems: document.querySelectorAll(".reveal")
};

// ---------- Initialization ----------
function init() {
    applyTheme();
    renderProgress();
    renderHistory();
    updateHeroMetrics();
    bindEvents();
    initRevealAnimations();
    updateCharacterCount();
}

function bindEvents() {
    elements.themeToggle.addEventListener("click", toggleTheme);
    elements.categorySelect.addEventListener("change", handleCategoryChange);
    elements.userInput.addEventListener("input", updateCharacterCount);
    elements.analyzeBtn.addEventListener("click", handleAnalyze);
    elements.clearBtn.addEventListener("click", clearInput);
    elements.clearHistoryBtn.addEventListener("click", clearHistory);
    elements.copyImprovedBtn.addEventListener("click", copyImprovedVersion);

    elements.ratingButtons.forEach((button) => {
        button.addEventListener("click", () => handleRating(button));
    });

    document.addEventListener("keydown", (event) => {
        const isMac = navigator.platform.toUpperCase().includes("MAC");
        const commandPressed = isMac ? event.metaKey : event.ctrlKey;

        if (commandPressed && event.key === "Enter") {
            event.preventDefault();
            handleAnalyze();
        }
    });
}

// ---------- Theme ----------
function applyTheme() {
    elements.body.classList.toggle("dark-mode", appState.theme === "dark");
}

function toggleTheme() {
    appState.theme = appState.theme === "dark" ? "light" : "dark";
    localStorage.setItem("promptpilot-theme", appState.theme);
    applyTheme();
    showToast(`Switched to ${appState.theme} mode`, "info");
}

// ---------- Category ----------
function handleCategoryChange() {
    appState.selectedCategory = elements.categorySelect.value;
    updateHeroMetrics();
    updateQualityHint();
}

// ---------- Input / UX ----------
function updateCharacterCount() {
    const value = elements.userInput.value.trim();
    const count = value.length;
    elements.charCount.textContent = `${count} character${count === 1 ? "" : "s"}`;
    updateQualityHint();
}

function updateQualityHint() {
    const text = elements.userInput.value.trim();
    const category = elements.categorySelect.value;

    if (!text) {
        elements.qualityHint.textContent = "Tip: include goal, context, and desired output.";
        return;
    }

    if (text.length < 25) {
        elements.qualityHint.textContent = "Too short. Add more intent, context, and constraints.";
        return;
    }

    if (!containsGoalLanguage(text)) {
        elements.qualityHint.textContent = "Add a clear objective so the AI knows what success looks like.";
        return;
    }

    if (category === "research" && !containsResearchSignals(text)) {
        elements.qualityHint.textContent = "For research, mention topic scope, depth, and output format.";
        return;
    }

    if (category === "email-drafting" && !containsAudienceSignals(text)) {
        elements.qualityHint.textContent = "For emails, specify audience, tone, and desired outcome.";
        return;
    }

    elements.qualityHint.textContent = "Good direction. More specificity can still improve output quality.";
}

function clearInput() {
    elements.userInput.value = "";
    updateCharacterCount();
    showToast("Input cleared", "info");
}

// ---------- Analysis ----------
function handleAnalyze() {
    const input = elements.userInput.value.trim();

    if (!input) {
        showToast("Please enter something to analyze first.", "warning");
        elements.userInput.focus();
        return;
    }

    if (input.length < 12) {
        showToast("Your input is too short to generate meaningful feedback.", "warning");
        return;
    }

    setLoading(true);

    // Simulated AI processing delay for polished UX
    setTimeout(() => {
        const feedback = generateFeedback(input, appState.selectedCategory);
        appState.currentFeedback = feedback;
        appState.skillScore = calculateNewSkillScore(appState.skillScore, feedback.score);
        appState.analysesCount += 1;

        persistMetrics();
        renderFeedback(feedback);
        renderProgress();
        saveToHistory(input, feedback, appState.selectedCategory);
        renderHistory();
        updateHeroMetrics();
        resetRatingSelection();

        setLoading(false);
        showToast("Analysis completed successfully.", "success");
    }, 1500);
}

function setLoading(isLoading) {
    appState.loading = isLoading;
    elements.analyzeBtn.disabled = isLoading;
    elements.analyzeBtn.style.opacity = isLoading ? "0.7" : "1";
    elements.feedbackStatus.textContent = isLoading ? "Analyzing..." : "Analysis complete";

    if (isLoading) {
        elements.emptyFeedback.classList.add("hidden");
        elements.feedbackContent.classList.add("hidden");
        elements.loadingState.classList.remove("hidden");
    } else {
        elements.loadingState.classList.add("hidden");
    }
}

function generateFeedback(input, category) {
    const normalized = input.toLowerCase();
    const wordCount = input.split(/\s+/).filter(Boolean).length;
    const hasQuestion = normalized.includes("?");
    const hasContext = containsContextSignals(normalized);
    const hasConstraints = containsConstraintSignals(normalized);
    const hasOutcome = containsGoalLanguage(normalized);
    const hasStructure = hasStructuralSignals(input);
    const categoryLabel = getCategoryLabel(category);

    const strengths = [];
    const weaknesses = [];
    const suggestions = [];

    if (wordCount >= 18) {
        strengths.push("The input has enough substance to give the AI a meaningful starting point.");
    } else {
        weaknesses.push("The input is brief, which limits context and reduces output quality.");
        suggestions.push("Expand the request with more detail so the AI can respond with higher precision.");
    }

    if (hasOutcome) {
        strengths.push("A clear objective is present, which helps guide the model toward a useful result.");
    } else {
        weaknesses.push("The desired outcome is unclear, so the AI may guess what you actually want.");
        suggestions.push("State the exact result you want, such as a summary, strategy, email, outline, or explanation.");
    }

    if (hasContext) {
        strengths.push("Relevant context is included, which improves AI alignment and reduces ambiguity.");
    } else {
        weaknesses.push("There is limited context, making the request vulnerable to generic answers.");
        suggestions.push("Add background details like audience, scenario, topic boundaries, or purpose.");
    }

    if (hasConstraints) {
        strengths.push("Useful constraints are present, helping narrow and improve the output.");
    } else {
        weaknesses.push("The request lacks constraints such as tone, format, length, or depth.");
        suggestions.push("Specify constraints like tone, length, format, audience, and style.");
    }

    if (hasStructure || hasQuestion) {
        strengths.push("The phrasing is relatively readable and signals some intent structure.");
    } else {
        weaknesses.push("The input is not clearly structured, which can reduce interpretation quality.");
        suggestions.push("Use clearer sentence structure or a short format like Goal / Context / Output.");
    }

    // Category-specific coaching
    addCategorySpecificGuidance(category, normalized, strengths, weaknesses, suggestions);

    const rawScore = calculateFeedbackScore({
        wordCount,
        hasOutcome,
        hasContext,
        hasConstraints,
        hasStructure,
        hasQuestion,
        category
    });

    const improvedVersion = buildImprovedVersion(input, category);

    return {
        category: categoryLabel,
        strengths: dedupeAndLimit(strengths, 4),
        weaknesses: dedupeAndLimit(weaknesses, 4),
        suggestions: dedupeAndLimit(suggestions, 4),
        improvedVersion,
        score: rawScore
    };
}

function addCategorySpecificGuidance(category, text, strengths, weaknesses, suggestions) {
    switch (category) {
        case "prompt-writing":
            if (text.includes("step by step") || text.includes("examples")) {
                strengths.push("The request hints at instructional depth, which is strong for prompt quality.");
            } else {
                suggestions.push("Ask for step-by-step reasoning, examples, or a structured output format.");
            }
            break;

        case "research":
            if (text.includes("sources") || text.includes("compare") || text.includes("pros and cons")) {
                strengths.push("The request shows research intent rather than a shallow information ask.");
            } else {
                weaknesses.push("The research direction is broad and may return surface-level information.");
                suggestions.push("Specify whether you want comparison, evidence, summary depth, or source-backed points.");
            }
            break;

        case "brainstorming":
            if (text.includes("ideas") || text.includes("creative") || text.includes("variations")) {
                strengths.push("The prompt leaves room for ideation, which is useful for brainstorming tasks.");
            } else {
                suggestions.push("For brainstorming, explicitly ask for multiple options, angles, or creative directions.");
            }
            break;

        case "email-drafting":
            if (text.includes("tone") || text.includes("professional") || text.includes("friendly")) {
                strengths.push("Tone awareness is present, which is essential for high-quality email drafting.");
            } else {
                weaknesses.push("The email prompt does not define tone, which may lead to mismatched communication.");
                suggestions.push("State whether the email should be formal, warm, concise, persuasive, or assertive.");
            }
            break;

        case "problem-solving":
            if (text.includes("issue") || text.includes("why") || text.includes("cause")) {
                strengths.push("The request signals analytical intent, which is valuable for diagnostic tasks.");
            } else {
                suggestions.push("Describe the problem, symptoms, constraints, and what kind of solution you want.");
            }
            break;

        default:
            break;
    }
}

function calculateFeedbackScore(data) {
    let score = 10;

    if (data.wordCount >= 18) score += 18;
    if (data.wordCount >= 40) score += 8;
    if (data.hasOutcome) score += 18;
    if (data.hasContext) score += 18;
    if (data.hasConstraints) score += 18;
    if (data.hasStructure) score += 12;
    if (data.hasQuestion) score += 6;

    return Math.min(score, 100);
}

function calculateNewSkillScore(currentScore, feedbackScore) {
    const blended = Math.round(currentScore * 0.68 + feedbackScore * 0.32);
    return Math.max(5, Math.min(100, blended));
}

function buildImprovedVersion(input, category) {
    const categoryMap = {
        "prompt-writing": "Create a high-quality response to the following prompt",
        "research": "Research the following topic with clear structure and useful depth",
        "brainstorming": "Generate multiple strong ideas for the following challenge",
        "email-drafting": "Draft a polished email based on the following intent",
        "problem-solving": "Analyze the following problem and propose a structured solution"
    };

    const intro = categoryMap[category] || "Improve the following request";
    const cleanInput = input.trim();

    return `${intro}.

Context:
${cleanInput}

Please improve the response by doing the following:
1. Identify the main objective clearly.
2. Organize the output in a structured and easy-to-follow format.
3. Use an appropriate tone for the intended audience.
4. Include enough specificity to avoid generic answers.
5. Where relevant, provide examples, options, or actionable next steps.

Return the answer in a polished, practical, and high-value format.`;
}

function renderFeedback(feedback) {
    renderList(elements.strengthsList, feedback.strengths);
    renderList(elements.weaknessesList, feedback.weaknesses);
    renderList(elements.suggestionsList, feedback.suggestions);
    elements.improvedVersion.textContent = feedback.improvedVersion;

    elements.feedbackContent.classList.remove("hidden");
    elements.emptyFeedback.classList.add("hidden");
    elements.feedbackStatus.textContent = `${feedback.category} analyzed`;
}

function renderList(listElement, items) {
    listElement.innerHTML = "";
    items.forEach((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        listElement.appendChild(li);
    });
}

// ---------- Progress ----------
function renderProgress() {
    const score = appState.skillScore;
    elements.scoreValue.textContent = score;
    elements.progressFill.style.width = `${score}%`;
    elements.skillBadge.textContent = getSkillLevel(score);
    elements.scoreDescription.textContent = getSkillDescription(score);
}

function getSkillLevel(score) {
    if (score < 35) return "Beginner";
    if (score < 70) return "Intermediate";
    return "Advanced";
}

function getSkillDescription(score) {
    if (score < 35) {
        return "Your prompts need more structure, specificity, and outcome direction.";
    }
    if (score < 70) {
        return "You are building stronger prompt habits, but you can still sharpen clarity and constraints.";
    }
    return "You write with strong intent and structure. Focus on nuance, precision, and advanced prompting patterns.";
}

// ---------- History ----------
function saveToHistory(input, feedback, category) {
    const item = {
        id: crypto.randomUUID ? crypto.randomUUID() : `item-${Date.now()}`,
        input,
        category,
        score: feedback.score,
        createdAt: new Date().toISOString(),
        feedback
    };

    appState.history.unshift(item);
    appState.history = appState.history.slice(0, 8);
    localStorage.setItem("promptpilot-history", JSON.stringify(appState.history));
}

function renderHistory() {
    elements.historyList.innerHTML = "";

    if (!appState.history.length) {
        elements.historyEmpty.classList.remove("hidden");
        return;
    }

    elements.historyEmpty.classList.add("hidden");

    appState.history.forEach((item) => {
        const button = document.createElement("button");
        button.className = "history-item";
        button.type = "button";
        button.innerHTML = `
      <div class="history-top">
        <span class="history-category">${getCategoryLabel(item.category)}</span>
        <span class="history-score">${item.score}/100</span>
      </div>
      <p class="history-preview">${truncateText(item.input, 92)}</p>
      <span class="history-time">${formatDate(item.createdAt)}</span>
    `;

        button.addEventListener("click", () => {
            loadHistoryItem(item);
        });

        elements.historyList.appendChild(button);
    });
}

function loadHistoryItem(item) {
    elements.userInput.value = item.input;
    elements.categorySelect.value = item.category;
    appState.selectedCategory = item.category;
    appState.currentFeedback = item.feedback;

    updateCharacterCount();
    renderFeedback(item.feedback);
    showToast("Loaded from history", "info");
}

function clearHistory() {
    if (!appState.history.length) {
        showToast("History is already empty.", "info");
        return;
    }

    appState.history = [];
    localStorage.setItem("promptpilot-history", JSON.stringify(appState.history));
    renderHistory();
    showToast("History cleared", "success");
}

// ---------- Rating ----------
function handleRating(button) {
    const rating = button.dataset.rating;
    resetRatingSelection();
    button.classList.add("active");
    showToast(`Thanks — you rated this feedback ${rating}/5`, "success");
}

function resetRatingSelection() {
    elements.ratingButtons.forEach((btn) => btn.classList.remove("active"));
}

// ---------- Copy ----------
async function copyImprovedVersion() {
    if (!appState.currentFeedback?.improvedVersion) {
        showToast("No improved version available yet.", "warning");
        return;
    }

    try {
        await navigator.clipboard.writeText(appState.currentFeedback.improvedVersion);
        showToast("Improved version copied to clipboard.", "success");
    } catch (error) {
        showToast("Could not copy to clipboard.", "warning");
        console.error("Clipboard copy failed:", error);
    }
}

// ---------- Hero Metrics ----------
function updateHeroMetrics() {
    elements.heroAnalyses.textContent = appState.analysesCount;
    elements.heroSkillLevel.textContent = getSkillLevel(appState.skillScore);
    elements.heroCategory.textContent = getCategoryLabel(elements.categorySelect.value || appState.selectedCategory);
}

function persistMetrics() {
    localStorage.setItem("promptpilot-skill-score", String(appState.skillScore));
    localStorage.setItem("promptpilot-analyses-count", String(appState.analysesCount));
}

// ---------- Toast ----------
function showToast(message, type = "info") {
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(10px)";
        toast.style.transition = "opacity 220ms ease, transform 220ms ease";

        setTimeout(() => toast.remove(), 240);
    }, 2800);
}

// ---------- Reveal Animations ----------
function initRevealAnimations() {
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12 }
    );

    elements.revealItems.forEach((item) => observer.observe(item));
}

// ---------- Utility ----------
function getCategoryLabel(value) {
    const labels = {
        "prompt-writing": "Prompt Writing",
        research: "Research Querying",
        brainstorming: "Brainstorming",
        "email-drafting": "Email Drafting",
        "problem-solving": "Problem Solving"
    };

    return labels[value] || "General";
}

function truncateText(text, maxLength) {
    return text.length > maxLength ? `${text.slice(0, maxLength).trim()}...` : text;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
    });
}

function dedupeAndLimit(items, limit = 4) {
    return [...new Set(items)].slice(0, limit);
}

function containsGoalLanguage(text) {
    const patterns = [
        "help me",
        "i want",
        "goal",
        "create",
        "write",
        "explain",
        "analyze",
        "generate",
        "draft",
        "improve",
        "compare",
        "build"
    ];
    return patterns.some((pattern) => text.includes(pattern));
}

function containsContextSignals(text) {
    const patterns = [
        "for",
        "because",
        "context",
        "audience",
        "background",
        "i am",
        "my",
        "project",
        "business",
        "student",
        "client",
        "team"
    ];
    return patterns.some((pattern) => text.includes(pattern));
}

function containsConstraintSignals(text) {
    const patterns = [
        "tone",
        "format",
        "bullet",
        "formal",
        "friendly",
        "short",
        "long",
        "step by step",
        "table",
        "professional",
        "concise",
        "detailed"
    ];
    return patterns.some((pattern) => text.includes(pattern));
}

function containsResearchSignals(text) {
    const patterns = ["sources", "compare", "evidence", "pros and cons", "summary", "data"];
    return patterns.some((pattern) => text.includes(pattern));
}

function containsAudienceSignals(text) {
    const patterns = ["client", "manager", "teacher", "team", "customer", "professor"];
    return patterns.some((pattern) => text.includes(pattern));
}

function hasStructuralSignals(text) {
    return text.includes(":") || text.includes("\n") || text.includes(",") || text.split(" ").length > 14;
}

// ---------- Start ----------
init();
/* =========================
   ENHANCEMENT PACK
   ========================= */

const enhancementState = {
    sessionCount: Number(sessionStorage.getItem("promptpilot-session-count")) || 0
};

// Safe init after existing app init
window.addEventListener("load", () => {
    cacheEnhancementElements();
    bindEnhancementEvents();
    renderAnalytics();
    updateChecklist();
    renderAchievements();

    if (elements.userInput) {
        elements.userInput.addEventListener("input", updateChecklist);
    }

    if (elements.categorySelect) {
        elements.categorySelect.addEventListener("change", renderAnalytics);
    }
});

function cacheEnhancementElements() {
    elements.exportHistoryBtn = document.getElementById("exportHistoryBtn");
    elements.avgScoreMetric = document.getElementById("avgScoreMetric");
    elements.bestScoreMetric = document.getElementById("bestScoreMetric");
    elements.sessionCountMetric = document.getElementById("sessionCountMetric");
    elements.topCategoryMetric = document.getElementById("topCategoryMetric");
    elements.smartChecklist = document.getElementById("smartChecklist");
    elements.inputComplexityBadge = document.getElementById("inputComplexityBadge");
    elements.achievementList = document.getElementById("achievementList");
    elements.templateButtons = document.querySelectorAll(".template-card");
}

function bindEnhancementEvents() {
    if (elements.exportHistoryBtn) {
        elements.exportHistoryBtn.addEventListener("click", exportHistoryData);
    }

    if (elements.templateButtons) {
        elements.templateButtons.forEach((button) => {
            button.addEventListener("click", () => applyTemplate(button.dataset.template));
        });
    }

    // Patch existing analyze function flow by observing analyze button click
    if (elements.analyzeBtn) {
        elements.analyzeBtn.addEventListener("click", () => {
            setTimeout(() => {
                if (appState.currentFeedback) {
                    enhancementState.sessionCount += 1;
                    sessionStorage.setItem("promptpilot-session-count", String(enhancementState.sessionCount));
                    renderAnalytics();
                    renderAchievements();
                    injectDeleteButtonsIntoHistory();
                }
            }, 1700);
        });
    }

    injectDeleteButtonsIntoHistory();
}

function renderAnalytics() {
    if (!elements.avgScoreMetric) return;

    const history = appState.history || [];
    const scores = history.map((item) => item.score);
    const avg = scores.length
        ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
        : 0;
    const best = scores.length ? Math.max(...scores) : 0;

    elements.avgScoreMetric.textContent = avg;
    elements.bestScoreMetric.textContent = best;
    elements.sessionCountMetric.textContent = enhancementState.sessionCount;
    elements.topCategoryMetric.textContent = getTopCategoryLabel(history);
}

function getTopCategoryLabel(history) {
    if (!history.length) return "—";

    const counts = {};
    history.forEach((item) => {
        counts[item.category] = (counts[item.category] || 0) + 1;
    });

    let topCategory = null;
    let topCount = 0;

    Object.keys(counts).forEach((key) => {
        if (counts[key] > topCount) {
            topCount = counts[key];
            topCategory = key;
        }
    });

    return getCategoryLabel(topCategory);
}

function updateChecklist() {
    if (!elements.smartChecklist || !elements.inputComplexityBadge || !elements.userInput) return;

    const text = elements.userInput.value.trim().toLowerCase();
    const items = elements.smartChecklist.querySelectorAll("li");

    const hasGoal = containsGoalLanguage(text);
    const hasContext = containsContextSignals(text);
    const hasConstraints = containsConstraintSignals(text);
    const hasStructure = hasStructuralSignals(elements.userInput.value);

    const checklistState = [hasGoal, hasContext, hasConstraints, hasStructure];

    items.forEach((item, index) => {
        item.classList.remove("done", "pending");
        item.classList.add(checklistState[index] ? "done" : "pending");
    });

    const completedCount = checklistState.filter(Boolean).length;
    updateComplexityBadge(completedCount, text.length);
}

function updateComplexityBadge(completedCount, textLength) {
    const badge = elements.inputComplexityBadge;
    if (!badge) return;

    badge.classList.remove("medium", "high");

    if (textLength < 20 || completedCount <= 1) {
        badge.textContent = "Low specificity";
        return;
    }

    if (completedCount <= 3) {
        badge.textContent = "Moderate structure";
        badge.classList.add("medium");
        return;
    }

    badge.textContent = "High-quality input";
    badge.classList.add("high");
}

function applyTemplate(type) {
    const templates = {
        prompt: `Goal:
I want you to help me achieve the following outcome.

Context:
Here is the background information you need to understand the request.

Constraints:
Keep the response specific, practical, and well-structured.

Output format:
Return the answer in clear sections with actionable next steps.

Request:
`,

        research: `Topic:
I want to research the following subject.

Objective:
Help me understand the topic deeply, not just superficially.

What I need:
- key ideas
- comparisons
- evidence or examples
- practical implications

Output format:
Give me a structured summary with clear sections and the most important takeaways.

Topic details:
`,

        email: `Audience:
Who is this email for?

Goal:
What should this email achieve?

Tone:
Professional / warm / concise / persuasive

Context:
What does the recipient need to know?

Call to action:
What do you want them to do after reading?

Draft the email:
`,

        brainstorm: `Challenge:
I need ideas for the following problem or opportunity.

Context:
Here is the background.

What I want:
Generate multiple creative directions, not just obvious ideas.

Constraints:
Make them realistic, differentiated, and useful.

Output format:
Return 8-10 ideas with a short explanation for each.

Challenge details:
`
    };

    if (!elements.userInput) return;

    const selected = templates[type] || "";
    elements.userInput.value = selected;
    elements.userInput.focus();
    updateCharacterCount();
    updateChecklist();
    showToast("Template inserted into workspace.", "success");
}

function exportHistoryData() {
    if (!appState.history.length) {
        showToast("There is no history to export yet.", "warning");
        return;
    }

    const exportPayload = {
        exportedAt: new Date().toISOString(),
        totalItems: appState.history.length,
        skillScore: appState.skillScore,
        analysesCount: appState.analysesCount,
        history: appState.history
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "promptpilot-history.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);

    showToast("History exported as JSON.", "success");
}

function renderAchievements() {
    if (!elements.achievementList) return;

    const history = appState.history || [];
    const bestScore = history.length ? Math.max(...history.map((item) => item.score)) : 0;
    const hasThreeAnalyses = appState.analysesCount >= 3;
    const firstAnalysis = appState.analysesCount >= 1;
    const hasGoodPromptImprovement = history.some((item) => item.score >= 55 && item.category === "prompt-writing");

    const badges = [
        { label: "First Analysis", unlocked: firstAnalysis },
        { label: "Score 70+", unlocked: bestScore >= 70 },
        { label: "3 Analyses", unlocked: hasThreeAnalyses },
        { label: "Prompt Improver", unlocked: hasGoodPromptImprovement }
    ];

    elements.achievementList.innerHTML = badges
        .map(
            (badge) =>
                `<div class="achievement-badge ${badge.unlocked ? "unlocked" : "locked"}">${badge.label}</div>`
        )
        .join("");
}

function injectDeleteButtonsIntoHistory() {
    if (!elements.historyList) return;

    const historyItems = elements.historyList.querySelectorAll(".history-item");

    historyItems.forEach((itemButton, index) => {
        if (itemButton.querySelector(".delete-history-btn")) return;

        const actions = document.createElement("div");
        actions.className = "history-actions";

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-history-btn";
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", (event) => {
            event.stopPropagation();

            const item = appState.history[index];
            if (!item) return;

            appState.history = appState.history.filter((entry) => entry.id !== item.id);
            localStorage.setItem("promptpilot-history", JSON.stringify(appState.history));
            renderHistory();
            renderAnalytics();
            renderAchievements();
            injectDeleteButtonsIntoHistory();
            showToast("History item deleted.", "success");
        });

        actions.appendChild(deleteButton);
        itemButton.appendChild(actions);
    });
}

// Enhance existing renderHistory if user re-renders history after analysis
const originalRenderHistory = renderHistory;
renderHistory = function patchedRenderHistory() {
    originalRenderHistory();
    renderAnalytics();
    renderAchievements();
    setTimeout(() => {
        injectDeleteButtonsIntoHistory();
    }, 0);
};

// Enhance existing handleAnalyze result follow-up indirectly
const originalRenderFeedback = renderFeedback;
renderFeedback = function patchedRenderFeedback(feedback) {
    originalRenderFeedback(feedback);
    renderAnalytics();
    renderAchievements();
};

// Keep analytics synced after clear history too
const originalClearHistory = clearHistory;
clearHistory = function patchedClearHistory() {
    originalClearHistory();
    renderAnalytics();
    renderAchievements();
};
