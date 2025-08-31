// Enhanced Quiz Game Application
class QuizGame {
    constructor() {
        this.currentQuestion = 0;
        this.score = 0;
        this.questions = [];
        this.selectedCategory = null;
        this.selectedDifficulty = null;
        this.timer = null;
        this.timeLeft = 30;
        this.hintsLeft = 3;
        this.skipsLeft = 2;
        this.streak = 0;
        this.bestStreak = 0;
        this.questionStartTime = 0;
        this.questionTimes = [];
        this.userAnswers = [];
        this.settings = {
            soundEnabled: true,
            timerDuration: 30,
            questionCount: 10
        };
        
        this.init();
    }

    init() {
        this.loadSettings();
        this.loadStats();
        this.bindEvents();
        this.updateStatsDisplay();
        this.addAnimationStyles();
    }

    addAnimationStyles() {
        const style = document.createElement('style');
        style.textContent = `
            @keyframes scoreFloat {
                0% { opacity: 1; transform: translateY(0); }
                100% { opacity: 0; transform: translateY(-30px); }
            }
            @keyframes slideInRight {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOutRight {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
            .pulse { animation: pulse 2s infinite; }
        `;
        document.head.appendChild(style);
    }

    bindEvents() {
        // Category and difficulty selection
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.selectCategory(e.target.closest('.category-btn')));
        });

        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.selectDifficulty(e.target.closest('.difficulty-btn')));
        });

        // Quiz controls
        document.getElementById('start-quiz').addEventListener('click', () => this.startQuiz());
        document.querySelectorAll('.answer-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.selectAnswer(e.target));
        });
        document.getElementById('hint-btn').addEventListener('click', () => this.useHint());
        document.getElementById('skip-btn').addEventListener('click', () => this.skipQuestion());

        // Navigation
        document.getElementById('play-again').addEventListener('click', () => this.goHome());
        document.getElementById('home-btn').addEventListener('click', () => this.goHome());
        document.getElementById('share-score').addEventListener('click', () => this.shareScore());
        document.getElementById('leaderboard-btn').addEventListener('click', () => this.showLeaderboard());
        document.getElementById('close-leaderboard').addEventListener('click', () => this.closeLeaderboard());

        // Settings
        document.getElementById('settings-btn').addEventListener('click', () => this.showSettings());
        document.getElementById('close-settings').addEventListener('click', () => this.closeSettings());
        document.getElementById('dark-mode-toggle').addEventListener('click', () => this.toggleDarkMode());
        document.getElementById('timer-range').addEventListener('input', (e) => {
            document.getElementById('timer-value').textContent = e.target.value + 's';
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));
    }

    selectCategory(btn) {
        document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        this.selectedCategory = btn.dataset.category;
        this.checkStartButton();
    }

    selectDifficulty(btn) {
        document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        this.selectedDifficulty = btn.dataset.difficulty;
        this.checkStartButton();
    }

    checkStartButton() {
        const startBtn = document.getElementById('start-quiz');
        if (this.selectedCategory && this.selectedDifficulty) {
            startBtn.disabled = false;
            startBtn.classList.add('pulse');
        } else {
            startBtn.disabled = true;
            startBtn.classList.remove('pulse');
        }
    }

    startQuiz() {
        this.showScreen('quiz-screen');
        this.currentQuestion = 0;
        this.score = 0;
        this.streak = 0;
        this.hintsLeft = 3;
        this.skipsLeft = 2;
        this.questionTimes = [];
        this.userAnswers = [];
        
        document.getElementById('category-display').textContent = this.selectedCategory.charAt(0).toUpperCase() + this.selectedCategory.slice(1);
        document.getElementById('difficulty-display').textContent = this.selectedDifficulty.charAt(0).toUpperCase() + this.selectedDifficulty.slice(1);
        
        this.questions = this.generateQuestions();
        this.displayQuestion();
        this.updateQuizDisplay();
    }

    generateQuestions() {
        const questionBank = this.getQuestionBank();
        const categoryQuestions = this.selectedCategory === 'mixed' 
            ? this.getMixedQuestions(questionBank)
            : questionBank[this.selectedCategory] || questionBank.general;
        
        const difficultyQuestions = categoryQuestions.filter(q => q.difficulty === this.selectedDifficulty);
        const shuffled = this.shuffleArray([...difficultyQuestions]);
        return shuffled.slice(0, this.settings.questionCount);
    }

    getMixedQuestions(questionBank) {
        const allQuestions = [];
        Object.values(questionBank).forEach(category => {
            allQuestions.push(...category);
        });
        return allQuestions;
    }

    displayQuestion() {
        if (this.currentQuestion >= this.questions.length) {
            this.endQuiz();
            return;
        }

        const question = this.questions[this.currentQuestion];
        this.questionStartTime = Date.now();
        
        document.getElementById('question-counter').textContent = `${this.currentQuestion + 1}/${this.questions.length}`;
        document.getElementById('question-text').textContent = question.question;
        
        const answerBtns = document.querySelectorAll('.answer-btn');
        const shuffledAnswers = this.shuffleAnswers(question);
        
        answerBtns.forEach((btn, index) => {
            if (index < shuffledAnswers.length) {
                btn.textContent = shuffledAnswers[index].text;
                btn.dataset.correct = shuffledAnswers[index].correct;
                btn.style.display = 'block';
                btn.style.opacity = '1';
                btn.classList.remove('selected', 'correct', 'incorrect', 'disabled');
                btn.disabled = false;
            } else {
                btn.style.display = 'none';
            }
        });

        this.startTimer();
        this.updateProgressBar();
        this.updateHintSkipButtons();
    }

    shuffleAnswers(question) {
        const answers = [
            { text: question.correct, correct: true },
            ...question.incorrect.map(ans => ({ text: ans, correct: false }))
        ];
        return this.shuffleArray(answers);
    }

    startTimer() {
        this.timeLeft = this.settings.timerDuration;
        this.updateTimerDisplay();
        
        this.timer = setInterval(() => {
            this.timeLeft--;
            this.updateTimerDisplay();
            
            if (this.timeLeft <= 0) {
                this.timeUp();
            }
        }, 1000);
    }

    updateTimerDisplay() {
        const timerElement = document.getElementById('timer');
        const timerCircle = document.querySelector('.timer-circle');
        
        timerElement.textContent = this.timeLeft;
        
        const percentage = (this.timeLeft / this.settings.timerDuration) * 360;
        timerCircle.style.background = `conic-gradient(var(--primary-color) ${percentage}deg, var(--bg-secondary) ${percentage}deg)`;
        
        timerCircle.classList.remove('warning', 'danger');
        if (this.timeLeft <= 10 && this.timeLeft > 5) {
            timerCircle.classList.add('warning');
        } else if (this.timeLeft <= 5) {
            timerCircle.classList.add('danger');
        }
    }

    selectAnswer(btn) {
        if (btn.disabled) return;
        
        clearInterval(this.timer);
        const questionTime = (Date.now() - this.questionStartTime) / 1000;
        this.questionTimes.push(questionTime);
        
        document.querySelectorAll('.answer-btn').forEach(b => {
            b.disabled = true;
            if (b.dataset.correct === 'true') {
                b.classList.add('correct');
            }
        });
        
        const isCorrect = btn.dataset.correct === 'true';
        const question = this.questions[this.currentQuestion];
        
        this.userAnswers.push({
            question: question.question,
            userAnswer: btn.textContent,
            correctAnswer: question.correct,
            isCorrect: isCorrect,
            timeSpent: questionTime
        });
        
        if (isCorrect) {
            this.handleCorrectAnswer(questionTime);
        } else {
            this.handleIncorrectAnswer();
            btn.classList.add('incorrect');
        }
        
        setTimeout(() => this.nextQuestion(), 2000);
    }

    handleCorrectAnswer(timeSpent) {
        this.streak++;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        
        let baseScore = { easy: 100, medium: 150, hard: 200 }[this.selectedDifficulty];
        let timeBonus = Math.max(0, (this.settings.timerDuration - timeSpent) / this.settings.timerDuration * 50);
        let streakBonus = this.streak > 1 ? (this.streak - 1) * 10 : 0;
        
        const questionScore = Math.round(baseScore + timeBonus + streakBonus);
        this.score += questionScore;
        
        this.playSound('correct');
        this.showScoreAnimation(questionScore);
        this.updateQuizDisplay();
    }

    handleIncorrectAnswer() {
        this.streak = 0;
        this.playSound('incorrect');
        this.updateQuizDisplay();
    }

    timeUp() {
        clearInterval(this.timer);
        this.handleIncorrectAnswer();
        
        this.userAnswers.push({
            question: this.questions[this.currentQuestion].question,
            userAnswer: 'Time Up',
            correctAnswer: this.questions[this.currentQuestion].correct,
            isCorrect: false,
            timeSpent: this.settings.timerDuration
        });
        
        document.querySelectorAll('.answer-btn').forEach(btn => {
            btn.disabled = true;
            if (btn.dataset.correct === 'true') {
                btn.classList.add('correct');
            }
        });
        
        setTimeout(() => this.nextQuestion(), 2000);
    }

    useHint() {
        if (this.hintsLeft <= 0) return;
        
        this.hintsLeft--;
        this.updateHintSkipButtons();
        
        const incorrectBtns = Array.from(document.querySelectorAll('.answer-btn'))
            .filter(btn => btn.dataset.correct === 'false' && btn.style.opacity !== '0.3');
        
        const toHide = incorrectBtns.slice(0, 2);
        toHide.forEach(btn => {
            btn.style.opacity = '0.3';
            btn.disabled = true;
        });
        
        this.playSound('hint');
        this.showNotification('Hint used! Two wrong answers removed.');
    }

    skipQuestion() {
        if (this.skipsLeft <= 0) return;
        
        this.skipsLeft--;
        clearInterval(this.timer);
        
        this.userAnswers.push({
            question: this.questions[this.currentQuestion].question,
            userAnswer: 'Skipped',
            correctAnswer: this.questions[this.currentQuestion].correct,
            isCorrect: false,
            timeSpent: this.settings.timerDuration - this.timeLeft
        });
        
        this.streak = 0;
        this.nextQuestion();
        this.playSound('skip');
    }

    nextQuestion() {
        this.currentQuestion++;
        this.displayQuestion();
    }

    updateQuizDisplay() {
        document.getElementById('current-score').textContent = this.score;
        document.getElementById('streak').textContent = this.streak;
    }

    updateProgressBar() {
        const progress = ((this.currentQuestion + 1) / this.questions.length) * 100;
        document.getElementById('progress-fill').style.width = `${progress}%`;
    }

    updateHintSkipButtons() {
        document.getElementById('hints-left').textContent = this.hintsLeft;
        document.getElementById('skips-left').textContent = this.skipsLeft;
        document.getElementById('hint-btn').disabled = this.hintsLeft <= 0;
        document.getElementById('skip-btn').disabled = this.skipsLeft <= 0;
    }

    endQuiz() {
        this.showScreen('results-screen');
        this.displayResults();
        this.saveScore();
        this.updateStats();
    }

    displayResults() {
        const correctAnswers = this.userAnswers.filter(a => a.isCorrect).length;
        const accuracy = Math.round((correctAnswers / this.questions.length) * 100);
        const avgTime = this.questionTimes.length > 0 
            ? Math.round(this.questionTimes.reduce((a, b) => a + b, 0) / this.questionTimes.length) : 0;

        document.getElementById('final-score-text').textContent = `Your Score: ${correctAnswers}/${this.questions.length}`;
        document.getElementById('score-percentage').textContent = `${accuracy}%`;
        document.getElementById('final-accuracy').textContent = `${accuracy}%`;
        document.getElementById('avg-time').textContent = `${avgTime}s`;
        document.getElementById('best-streak').textContent = this.bestStreak;

        const reviewContainer = document.getElementById('question-review');
        reviewContainer.innerHTML = '';
        
        this.userAnswers.forEach((answer, index) => {
            const item = document.createElement('div');
            item.className = `question-review-item ${answer.isCorrect ? 'correct' : 'incorrect'}`;
            item.innerHTML = `
                <div><strong>Q${index + 1}:</strong> ${answer.question}</div>
                <div>Your Answer: ${answer.userAnswer}</div>
                <div>Correct Answer: ${answer.correctAnswer}</div>
                <div>Time: ${Math.round(answer.timeSpent)}s</div>
            `;
            reviewContainer.appendChild(item);
        });
    }

    shareScore() {
        const correctAnswers = this.userAnswers.filter(a => a.isCorrect).length;
        const accuracy = Math.round((correctAnswers / this.questions.length) * 100);
        
        const shareText = `🧠 I scored ${correctAnswers}/${this.questions.length} (${accuracy}%) on SkillCraft Quiz!\nCategory: ${this.selectedCategory} | Difficulty: ${this.selectedDifficulty}`;

        if (navigator.share) {
            navigator.share({ title: 'SkillCraft Quiz Score', text: shareText });
        } else {
            navigator.clipboard.writeText(shareText).then(() => {
                this.showNotification('Score copied to clipboard!');
            });
        }
    }

    showLeaderboard() {
        this.showScreen('leaderboard-screen');
        this.updateLeaderboard();
    }

    closeLeaderboard() {
        this.showScreen('home-screen');
    }

    updateLeaderboard() {
        const scores = this.getStoredScores();
        const leaderboardList = document.getElementById('leaderboard-list');
        const sortedScores = scores.sort((a, b) => b.score - a.score);
        
        leaderboardList.innerHTML = '';
        
        if (sortedScores.length === 0) {
            leaderboardList.innerHTML = '<div style="text-align: center; padding: 40px;">No scores yet!</div>';
            return;
        }
        
        sortedScores.slice(0, 10).forEach((scoreData, index) => {
            const item = document.createElement('div');
            item.className = 'leaderboard-item';
            const medal = index < 3 ? ['🥇', '🥈', '🥉'][index] : `#${index + 1}`;
            
            item.innerHTML = `
                <div class="leaderboard-rank">${medal}</div>
                <div class="leaderboard-info">
                    <div class="leaderboard-name">Player ${scoreData.id.slice(-4)}</div>
                    <div class="leaderboard-details">${scoreData.category} • ${scoreData.difficulty} • ${scoreData.accuracy}%</div>
                </div>
                <div class="leaderboard-score">${scoreData.score}</div>
            `;
            leaderboardList.appendChild(item);
        });
    }

    showSettings() {
        document.getElementById('settings-modal').classList.add('active');
        document.getElementById('sound-toggle').checked = this.settings.soundEnabled;
        document.getElementById('timer-range').value = this.settings.timerDuration;
        document.getElementById('timer-value').textContent = this.settings.timerDuration + 's';
        document.getElementById('question-count').value = this.settings.questionCount;
    }

    closeSettings() {
        this.settings.soundEnabled = document.getElementById('sound-toggle').checked;
        this.settings.timerDuration = parseInt(document.getElementById('timer-range').value);
        this.settings.questionCount = parseInt(document.getElementById('question-count').value);
        
        this.saveSettings();
        document.getElementById('settings-modal').classList.remove('active');
        this.showNotification('Settings saved!');
    }

    toggleDarkMode() {
        const body = document.body;
        const isDark = body.dataset.theme === 'dark';
        body.dataset.theme = isDark ? 'light' : 'dark';
        
        const icon = document.querySelector('#dark-mode-toggle i');
        icon.className = isDark ? 'fas fa-moon' : 'fas fa-sun';
        
        localStorage.setItem('darkMode', !isDark);
    }

    handleKeyboard(e) {
        if (document.getElementById('quiz-screen').classList.contains('active')) {
            switch(e.key) {
                case '1': case '2': case '3': case '4':
                    const answerIndex = parseInt(e.key) - 1;
                    const answerBtn = document.querySelectorAll('.answer-btn')[answerIndex];
                    if (answerBtn && !answerBtn.disabled && answerBtn.style.display !== 'none') {
                        this.selectAnswer(answerBtn);
                    }
                    break;
                case 'h': case 'H':
                    this.useHint();
                    break;
                case 's': case 'S':
                    this.skipQuestion();
                    break;
            }
        }
    }

    goHome() {
        this.showScreen('home-screen');
        document.querySelectorAll('.category-btn, .difficulty-btn').forEach(btn => btn.classList.remove('selected'));
        this.selectedCategory = null;
        this.selectedDifficulty = null;
        this.checkStartButton();
    }

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => screen.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
    }

    shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    playSound(type) {
        if (!this.settings.soundEnabled) return;
        
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            const frequencies = {
                correct: 523.25,
                incorrect: 220,
                hint: 440,
                skip: 330
            };
            
            oscillator.frequency.setValueAtTime(frequencies[type] || 440, audioContext.currentTime);
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
        } catch (e) {
            console.log('Audio not supported');
        }
    }

    showScoreAnimation(points) {
        const scoreElement = document.getElementById('current-score');
        const animation = document.createElement('div');
        animation.textContent = `+${points}`;
        animation.style.cssText = `
            position: absolute; color: var(--success-color); font-weight: bold;
            font-size: 1.2rem; pointer-events: none; top: -30px; left: 50%;
            transform: translateX(-50%); animation: scoreFloat 1s ease-out forwards;
        `;
        
        scoreElement.parentNode.style.position = 'relative';
        scoreElement.parentNode.appendChild(animation);
        setTimeout(() => animation.remove(), 1000);
    }

    showNotification(message) {
        const notification = document.createElement('div');
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed; top: 20px; right: 20px; background: var(--success-color);
            color: white; padding: 15px 25px; border-radius: var(--border-radius);
            box-shadow: var(--shadow); z-index: 1001; animation: slideInRight 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease forwards';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    saveScore() {
        const scoreData = {
            id: Date.now().toString(),
            score: this.score,
            category: this.selectedCategory,
            difficulty: this.selectedDifficulty,
            accuracy: Math.round((this.userAnswers.filter(a => a.isCorrect).length / this.questions.length) * 100),
            date: new Date().toISOString(),
            bestStreak: this.bestStreak
        };
        
        const scores = this.getStoredScores();
        scores.push(scoreData);
        localStorage.setItem('quizScores', JSON.stringify(scores));
    }

    getStoredScores() {
        return JSON.parse(localStorage.getItem('quizScores') || '[]');
    }

    updateStats() {
        const scores = this.getStoredScores();
        const totalScore = scores.reduce((sum, score) => sum + score.score, 0);
        const gamesPlayed = scores.length;
        const totalCorrect = scores.reduce((sum, score) => sum + (score.accuracy / 100 * this.settings.questionCount), 0);
        const totalQuestions = gamesPlayed * this.settings.questionCount;
        const overallAccuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
        
        localStorage.setItem('quizStats', JSON.stringify({
            totalScore, gamesPlayed, accuracy: overallAccuracy
        }));
        
        this.updateStatsDisplay();
    }

    updateStatsDisplay() {
        const stats = JSON.parse(localStorage.getItem('quizStats') || '{"totalScore":0,"gamesPlayed":0,"accuracy":0}');
        document.getElementById('total-score').textContent = stats.totalScore;
        document.getElementById('games-played').textContent = stats.gamesPlayed;
        document.getElementById('accuracy').textContent = `${stats.accuracy}%`;
    }

    loadStats() {
        this.updateStatsDisplay();
    }

    saveSettings() {
        localStorage.setItem('quizSettings', JSON.stringify(this.settings));
    }

    loadSettings() {
        const saved = localStorage.getItem('quizSettings');
        if (saved) {
            this.settings = { ...this.settings, ...JSON.parse(saved) };
        }
        
        const darkMode = localStorage.getItem('darkMode') === 'true';
        if (darkMode) {
            document.body.dataset.theme = 'dark';
            document.querySelector('#dark-mode-toggle i').className = 'fas fa-sun';
        }
    }

    getQuestionBank() {
        return {
            general: [
                { question: "What is the capital of France?", correct: "Paris", incorrect: ["London", "Berlin", "Madrid"], difficulty: "easy" },
                { question: "Which planet is known as the Red Planet?", correct: "Mars", incorrect: ["Venus", "Jupiter", "Saturn"], difficulty: "easy" },
                { question: "What is the largest mammal in the world?", correct: "Blue Whale", incorrect: ["African Elephant", "Giraffe", "Hippopotamus"], difficulty: "medium" },
                { question: "In which year did World War II end?", correct: "1945", incorrect: ["1944", "1946", "1943"], difficulty: "medium" },
                { question: "What is the chemical symbol for gold?", correct: "Au", incorrect: ["Go", "Gd", "Ag"], difficulty: "hard" },
                { question: "Which country has the most natural lakes?", correct: "Canada", incorrect: ["Russia", "Finland", "Sweden"], difficulty: "hard" }
            ],
            science: [
                { question: "What gas do plants absorb during photosynthesis?", correct: "Carbon Dioxide", incorrect: ["Oxygen", "Nitrogen", "Hydrogen"], difficulty: "easy" },
                { question: "What is the hardest natural substance on Earth?", correct: "Diamond", incorrect: ["Quartz", "Titanium", "Granite"], difficulty: "medium" },
                { question: "How many bones are in an adult human body?", correct: "206", incorrect: ["204", "208", "210"], difficulty: "medium" },
                { question: "What is the pH level of pure water?", correct: "7", incorrect: ["6", "8", "0"], difficulty: "easy" },
                { question: "What is the speed of light in vacuum?", correct: "299,792,458 m/s", incorrect: ["300,000,000 m/s", "299,000,000 m/s", "298,792,458 m/s"], difficulty: "hard" }
            ],
            technology: [
                { question: "What does 'HTTP' stand for?", correct: "HyperText Transfer Protocol", incorrect: ["High Tech Transfer Protocol", "HyperText Transmission Protocol", "High Transfer Text Protocol"], difficulty: "medium" },
                { question: "Who founded Microsoft?", correct: "Bill Gates and Paul Allen", incorrect: ["Steve Jobs and Steve Wozniak", "Larry Page and Sergey Brin", "Mark Zuckerberg"], difficulty: "easy" },
                { question: "What does 'AI' stand for?", correct: "Artificial Intelligence", incorrect: ["Automated Intelligence", "Advanced Intelligence", "Algorithmic Intelligence"], difficulty: "easy" },
                { question: "What is the binary representation of decimal 10?", correct: "1010", incorrect: ["1100", "1001", "1110"], difficulty: "hard" },
                { question: "Which language is known as 'language of the web'?", correct: "JavaScript", incorrect: ["Python", "Java", "C++"], difficulty: "medium" }
            ],
            history: [
                { question: "Who was the first President of the United States?", correct: "George Washington", incorrect: ["John Adams", "Thomas Jefferson", "Benjamin Franklin"], difficulty: "easy" },
                { question: "In which year did the Berlin Wall fall?", correct: "1989", incorrect: ["1987", "1991", "1985"], difficulty: "medium" },
                { question: "Which ancient wonder was located in Alexandria?", correct: "Lighthouse of Alexandria", incorrect: ["Hanging Gardens", "Colossus of Rhodes", "Statue of Zeus"], difficulty: "hard" },
                { question: "Who painted the Mona Lisa?", correct: "Leonardo da Vinci", incorrect: ["Michelangelo", "Raphael", "Donatello"], difficulty: "easy" },
                { question: "Which empire was ruled by Julius Caesar?", correct: "Roman Empire", incorrect: ["Greek Empire", "Persian Empire", "Byzantine Empire"], difficulty: "medium" }
            ],
            sports: [
                { question: "How many players are on a basketball team on court?", correct: "5", incorrect: ["6", "7", "4"], difficulty: "easy" },
                { question: "Which country won the 2018 FIFA World Cup?", correct: "France", incorrect: ["Croatia", "Belgium", "England"], difficulty: "medium" },
                { question: "What is the maximum score possible in ten-pin bowling?", correct: "300", incorrect: ["250", "280", "320"], difficulty: "hard" },
                { question: "In which sport would you perform a slam dunk?", correct: "Basketball", incorrect: ["Volleyball", "Tennis", "Badminton"], difficulty: "easy" },
                { question: "How long is a marathon race?", correct: "26.2 miles", incorrect: ["25 miles", "27 miles", "24.5 miles"], difficulty: "medium" }
            ]
        };
    }
}

// Initialize the game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.quizGame = new QuizGame();
});

// Additional utility functions
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function getRandomElement(array) {
    return array[Math.floor(Math.random() * array.length)];
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}
