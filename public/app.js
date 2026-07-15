document.addEventListener('DOMContentLoaded', () => {
    
    // API Endpoints
    const API_GENERATE = '/api/generate-recipe';
    const API_LIMIT_STATUS = '/api/limit-status';

    /* ==========================================================================
       0. LOGIN & PASSWORD CONTROL (CALM EXPERIENCE)
       ========================================================================== */
    const screenLogin = document.getElementById('screen-login');
    const loginForm = document.getElementById('login-form');
    const loginEmailInput = document.getElementById('login-email');
    const loginPasswordInput = document.getElementById('login-password');
    const loginError = document.getElementById('login-error');
    const btnLogout = document.getElementById('btn-logout');

    function checkLoginStatus() {
        const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
        if (isLoggedIn) {
            screenLogin.classList.add('d-none');
        } else {
            screenLogin.classList.remove('d-none');
        }
    }

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = loginEmailInput.value.trim();
            const password = loginPasswordInput.value.trim();

            if (!email || !password) {
                loginError.textContent = 'Please fill in all fields.';
                loginError.classList.remove('d-none');
                return;
            }

            // Call backend API for authentication
            fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            })
            .then(res => {
                if (!res.ok) {
                    throw new Error('Incorrect credentials');
                }
                return res.json();
            })
            .then(data => {
                if (data.success) {
                    localStorage.setItem('isLoggedIn', 'true');
                    localStorage.setItem('userEmail', email.toLowerCase());
                    screenLogin.classList.add('d-none');
                    loginError.classList.add('d-none');
                    showScreen('home');
                } else {
                    loginError.textContent = data.error || 'Incorrect email or password.';
                    loginError.classList.remove('d-none');
                }
            })
            .catch(err => {
                console.warn('Error connecting to server. Attempting offline fallback...', err);
                // Fallback to local dev login
                if (email.toLowerCase() === 'couple@fitinhome.com' && password === 'fitinhome') {
                    localStorage.setItem('isLoggedIn', 'true');
                    localStorage.setItem('userEmail', email.toLowerCase());
                    screenLogin.classList.add('d-none');
                    loginError.classList.add('d-none');
                    showScreen('home');
                } else {
                    loginError.textContent = 'Incorrect email or password.';
                    loginError.classList.remove('d-none');
                }
            });
        });
    }

    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            localStorage.removeItem('isLoggedIn');
            checkLoginStatus();
        });
    }

    const formChangePassword = document.getElementById('form-change-password');
    if (formChangePassword) {
        formChangePassword.addEventListener('submit', (e) => {
            e.preventDefault();
            const currentPassword = document.getElementById('change-current-password').value.trim();
            const newPassword = document.getElementById('change-new-password').value.trim();
            const msgSuccess = document.getElementById('change-password-message');
            const msgError = document.getElementById('change-password-error');
            const email = localStorage.getItem('userEmail');

            if (!email) {
                msgError.textContent = 'Error: User not identified. Please reload the page.';
                msgError.classList.remove('d-none');
                return;
            }

            if (newPassword.length < 6) {
                msgError.textContent = 'The new password must be at least 6 characters.';
                msgError.classList.remove('d-none');
                msgSuccess.classList.add('d-none');
                return;
            }

            fetch('/api/auth/change-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, currentPassword, newPassword })
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    msgSuccess.textContent = 'Password updated successfully!';
                    msgSuccess.classList.remove('d-none');
                    msgError.classList.add('d-none');
                    formChangePassword.reset();
                } else {
                    msgError.textContent = data.error || 'Error changing password.';
                    msgError.classList.remove('d-none');
                    msgSuccess.classList.add('d-none');
                }
            })
            .catch(err => {
                console.error('Error connecting to server:', err);
                msgError.textContent = 'Error connecting to server. Please try again later.';
                msgError.classList.remove('d-none');
                msgSuccess.classList.add('d-none');
            });
        });
    }

    // Initialize check
    checkLoginStatus();

    /* ==========================================================================
       0.5. PROFILE PICTURE UPLOAD & PERSISTENCE
       ========================================================================== */
    const profilePicInput = document.getElementById('profile-pic-input');
    const btnAvatarUpload = document.getElementById('btn-avatar-upload');
    const avatarDisplayContent = document.getElementById('avatar-display-content');

    function loadProfilePicture() {
        const storedPic = localStorage.getItem('profile_picture');
        if (storedPic && avatarDisplayContent) {
            avatarDisplayContent.innerHTML = `<img src="${storedPic}" alt="Profile picture">`;
        }
    }

    if (btnAvatarUpload && profilePicInput) {
        btnAvatarUpload.addEventListener('click', () => {
            profilePicInput.click();
        });

        profilePicInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                if (!file.type.startsWith('image/')) {
                    alert('Please select a valid image.');
                    return;
                }

                const reader = new FileReader();
                reader.onload = (event) => {
                    const base64Data = event.target.result;
                    
                    try {
                        localStorage.setItem('profile_picture', base64Data);
                        if (avatarDisplayContent) {
                            avatarDisplayContent.innerHTML = `<img src="${base64Data}" alt="Profile picture">`;
                        }
                    } catch (e) {
                        alert('The selected image is too large. Choose a smaller photo (under 2MB).');
                    }
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Load stored picture
    loadProfilePicture();

    /* ==========================================================================
       1. SCREEN NAVIGATION & TAB BAR CONTROL
       ========================================================================== */
    const screens = {
        home: document.getElementById('screen-home'),
        recipe: document.getElementById('screen-recipe-details'),
        saved: document.getElementById('screen-saved'),
        water: document.getElementById('screen-water'),
        profile: document.getElementById('screen-profile')
    };

    const navBtns = {
        home: document.getElementById('nav-btn-home'),
        saved: document.getElementById('nav-btn-saved'),
        water: document.getElementById('nav-btn-water'),
        profile: document.getElementById('nav-btn-profile')
    };

    function showScreen(screenId) {
        // Hide all screens
        Object.values(screens).forEach(screen => {
            if (screen) {
                screen.classList.add('d-none');
                screen.classList.remove('active');
            }
        });
        
        // Show target screen
        if (screens[screenId]) {
            screens[screenId].classList.remove('d-none');
            screens[screenId].classList.add('active');
        }

        // Update tab buttons active class (if it corresponds to a tab)
        Object.keys(navBtns).forEach(key => {
            if (navBtns[key]) {
                if (key === screenId) {
                    navBtns[key].classList.add('active');
                } else {
                    navBtns[key].classList.remove('active');
                }
            }
        });
    }

    navBtns.home.addEventListener('click', () => showScreen('home'));
    navBtns.saved.addEventListener('click', () => {
        renderSavedRecipes();
        showScreen('saved');
    });
    if (navBtns.water) {
        navBtns.water.addEventListener('click', () => {
            showScreen('water');
            initWaterScreen(); // Refresh when opening
        });
    }
    navBtns.profile.addEventListener('click', () => showScreen('profile'));

    const btnBackToHome = document.getElementById('btn-back-to-home');
    btnBackToHome.addEventListener('click', () => {
        resetTimer();
        showScreen('home');
    });

    /* ==========================================================================
       2. INGREDIENTS SELECTOR & BUTTON ACTION
       ========================================================================== */
    const cards = document.querySelectorAll('.ingredient-card');
    const btnGenerate = document.getElementById('btn-generate');
    const ingredientsGrid = document.querySelector('.ingredients-grid');
    const inputCustomIngredient = document.getElementById('custom-ingredient-input');
    const btnAddCustomIngredient = document.getElementById('btn-add-custom-ingredient');
    
    let selectedIngredients = [];

    // Helper to toggle card state
    function setupCardEventListener(card) {
        card.addEventListener('click', () => {
            card.classList.toggle('active');
            const name = card.getAttribute('data-name');
            
            if (card.classList.contains('active')) {
                if (!selectedIngredients.includes(name)) {
                    selectedIngredients.push(name);
                }
            } else {
                selectedIngredients = selectedIngredients.filter(item => item !== name);
            }
            
            updateGenerateButtonState();
        });
    }

    function updateGenerateButtonState() {
        if (selectedIngredients.length >= 3) {
            btnGenerate.removeAttribute('disabled');
        } else {
            btnGenerate.setAttribute('disabled', 'true');
        }
    }

    // Set up existing cards
    cards.forEach(card => {
        setupCardEventListener(card);
    });

    // Custom Ingredient Adder function
    function addCustomIngredient() {
        const text = inputCustomIngredient.value.trim().toLowerCase();
        if (!text) return;
        
        // Prevent duplicates in selection
        if (selectedIngredients.includes(text)) {
            alert('This ingredient is already selected!');
            inputCustomIngredient.value = '';
            return;
        }

        // Check if card already exists in DOM
        const existingCard = Array.from(document.querySelectorAll('.ingredient-card'))
            .find(c => c.getAttribute('data-name') === text);
            
        if (existingCard) {
            if (!existingCard.classList.contains('active')) {
                existingCard.classList.add('active');
                selectedIngredients.push(text);
                updateGenerateButtonState();
            }
            inputCustomIngredient.value = '';
            return;
        }

        // Create new card element
        const newCard = document.createElement('div');
        newCard.className = 'ingredient-card active';
        newCard.setAttribute('data-name', text);
        
        // Format first letter to uppercase for display
        const displayLabel = text.charAt(0).toUpperCase() + text.slice(1);
        
        newCard.innerHTML = `
            <div class="card-emoji"><i class="fa-solid fa-basket-shopping"></i></div>
            <span>${displayLabel}</span>
        `;
        
        // Add listener and insert at start of grid
        setupCardEventListener(newCard);
        ingredientsGrid.insertBefore(newCard, ingredientsGrid.firstChild);
        
        // Add to selected list
        selectedIngredients.push(text);
        updateGenerateButtonState();
        
        // Clear input
        inputCustomIngredient.value = '';
    }

    // Trigger on button click or Enter key
    btnAddCustomIngredient.addEventListener('click', addCustomIngredient);
    inputCustomIngredient.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addCustomIngredient();
        }
    });

    /* ==========================================================================
       3. API INTEGRATION (GEMINI FLASH CALLS)
       ========================================================================== */
    const appLoader = document.getElementById('app-loader');
    const apiStatus = document.getElementById('api-status');
    const statusText = document.getElementById('status-text');
    const limitVal = document.getElementById('limit-val');
    const limitProgress = document.getElementById('limit-progress');
    
    let currentRecipe = null; // Temp holder for generated recipe

    // Check API and limit status on startup
    async function updateLimitStatus() {
        try {
            const res = await fetch(API_LIMIT_STATUS);
            const data = await res.json();
            
            const remaining = data.remaining;
            limitVal.textContent = `${remaining} / 5`;
            limitProgress.style.width = `${(remaining / 5) * 100}%`;
            
            // Update status badge
            apiStatus.classList.add('online');
            statusText.textContent = 'Gemini 2.5 Flash';
            
            return remaining;
        } catch (error) {
            console.error('Failed to retrieve limit status:', error);
            apiStatus.classList.remove('online');
            statusText.textContent = 'Offline Mode';
            return 5;
        }
    }

    updateLimitStatus();

    // Trigger recipe generation
    btnGenerate.addEventListener('click', async () => {
        if (selectedIngredients.length < 3) return;
        
        const notes = document.getElementById('custom-notes').value;
        
        // Read profile settings
        const goal = document.getElementById('select-goal').value;
        const diet = document.getElementById('select-diet').value;
        const level = document.getElementById('select-level').value;
        
        // Show loader
        appLoader.classList.remove('d-none');
        
        try {
            const res = await fetch(API_GENERATE, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ingredients: selectedIngredients,
                    notes: notes,
                    goal: goal,
                    diet: diet,
                    level: level,
                    lang: 'en'
                })
            });
            
            const data = await res.json();
            
            if (!res.ok) {
                throw new Error(data.error || 'Unknown error');
            }
            
            currentRecipe = data.recipe;
            
            // Render recipe details on Screen 2
            displayRecipe(currentRecipe);
            
            // Update limits
            updateLimitStatus();
            
            // Switch screen
            showScreen('recipe');
            
        } catch (error) {
            alert(`⚠️ Error: ${error.message}\nYou have reached the limit of 5 recipes generated today or your API key is invalid.`);
        } finally {
            appLoader.classList.add('d-none');
        }
    });

    function displayRecipe(recipe) {
        // Elements
        document.getElementById('r-title').textContent = recipe.title;
        document.getElementById('r-time').textContent = recipe.prep_time;
        document.getElementById('r-kcal').textContent = recipe.calories;
        document.getElementById('r-kcal-highlight').textContent = recipe.calories;
        
        document.getElementById('macro-prot').textContent = recipe.macros.protein;
        document.getElementById('macro-carb').textContent = recipe.macros.carbohydrates;
        document.getElementById('macro-fat').textContent = recipe.macros.fat;

        // Ingredients Used list
        const ingredientsContainer = document.getElementById('r-ingredients');
        ingredientsContainer.innerHTML = '';
        recipe.used_ingredients.forEach(item => {
            const li = document.createElement('li');
            li.textContent = item;
            ingredientsContainer.appendChild(li);
        });

        // Steps List
        const stepsContainer = document.getElementById('r-steps');
        stepsContainer.innerHTML = '';
        recipe.directions.forEach(step => {
            const li = document.createElement('li');
            li.textContent = step;
            stepsContainer.appendChild(li);
        });

        // Setup timer initial value
        initTimer(recipe.prep_time);

        // Check if already favorited
        const saved = getSavedRecipes();
        const isAlreadySaved = saved.some(item => item.title === recipe.title);
        const btnSave = document.getElementById('btn-save-recipe');
        
        if (isAlreadySaved) {
            btnSave.innerHTML = '<i class="fa-solid fa-check"></i> Recipe Saved';
            btnSave.setAttribute('disabled', 'true');
        } else {
            btnSave.innerHTML = '<i class="fa-solid fa-bookmark"></i> Save this Recipe';
            btnSave.removeAttribute('disabled');
        }
    }

    /* ==========================================================================
       4. INTERACTIVE KITCHEN TIMER
       ========================================================================== */
    let timerInterval = null;
    let totalSeconds = 0;
    const timerDisplay = document.getElementById('timer-display');
    const btnTimerToggle = document.getElementById('btn-timer-toggle');
    const btnTimerReset = document.getElementById('btn-timer-reset');
    const timerCircle = document.querySelector('.timer-circle');

    function initTimer(minutes) {
        resetTimer();
        totalSeconds = minutes * 60;
        updateTimerDisplay();
    }

    function updateTimerDisplay() {
        const min = Math.floor(totalSeconds / 60);
        const sec = totalSeconds % 60;
        timerDisplay.textContent = `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
    }

    function toggleTimer() {
        if (timerInterval) {
            // Pause
            clearInterval(timerInterval);
            timerInterval = null;
            btnTimerToggle.innerHTML = '<i class="fa-solid fa-play"></i> Resume';
            timerCircle.classList.remove('running');
        } else {
            // Start
            if (totalSeconds <= 0) return;
            timerCircle.classList.add('running');
            btnTimerToggle.innerHTML = '<i class="fa-solid fa-pause"></i> Pause';
            
            timerInterval = setInterval(() => {
                totalSeconds--;
                updateTimerDisplay();
                
                if (totalSeconds <= 0) {
                    clearInterval(timerInterval);
                    timerInterval = null;
                    btnTimerToggle.innerHTML = '<i class="fa-solid fa-circle-check"></i> Ready!';
                    timerCircle.classList.remove('running');
                    alert('⏰ Your express healthy recipe is ready! Enjoy your meal!');
                }
            }, 1000);
        }
    }

    function resetTimer() {
        clearInterval(timerInterval);
        timerInterval = null;
        btnTimerToggle.innerHTML = '<i class="fa-solid fa-play"></i> Start';
        timerCircle.classList.remove('running');
    }

    btnTimerToggle.addEventListener('click', toggleTimer);
    btnTimerReset.addEventListener('click', () => {
        if (currentRecipe) {
            initTimer(currentRecipe.prep_time);
        }
    });

    /* ==========================================================================
       5. LOCALSTORAGE FAVORITES LOGIC
       ========================================================================== */
    const btnSaveRecipe = document.getElementById('btn-save-recipe');
    
    function getSavedRecipes() {
        const data = localStorage.getItem('fit_in_home_saved');
        return data ? JSON.parse(data) : [];
    }

    function saveRecipe(recipe) {
        const saved = getSavedRecipes();
        // Avoid duplicates
        if (!saved.some(item => item.title === recipe.title)) {
            saved.push(recipe);
            localStorage.setItem('fit_in_home_saved', JSON.stringify(saved));
        }
    }

    function deleteRecipe(title) {
        let saved = getSavedRecipes();
        saved = saved.filter(item => item.title !== title);
        localStorage.setItem('fit_in_home_saved', JSON.stringify(saved));
        renderSavedRecipes();
    }

    btnSaveRecipe.addEventListener('click', () => {
        if (currentRecipe) {
            saveRecipe(currentRecipe);
            btnSaveRecipe.innerHTML = '<i class="fa-solid fa-check"></i> Recipe Saved';
            btnSaveRecipe.setAttribute('disabled', 'true');
        }
    });

    function renderSavedRecipes() {
        const container = document.getElementById('saved-recipes-list');
        const emptyState = document.getElementById('saved-empty-state');
        
        // Remove existing items except empty state
        const items = container.querySelectorAll('.saved-recipe-item');
        items.forEach(el => el.remove());

        const saved = getSavedRecipes();

        if (saved.length === 0) {
            emptyState.classList.remove('d-none');
            return;
        }

        emptyState.classList.add('d-none');

        saved.forEach(recipe => {
            const div = document.createElement('div');
            div.className = 'saved-recipe-item';
            
            div.innerHTML = `
                <div class="saved-info">
                    <h4>${recipe.title}</h4>
                    <div class="saved-meta">
                        <span><i class="fa-solid fa-clock"></i> ${recipe.prep_time} min</span>
                        <span><i class="fa-solid fa-fire"></i> ${recipe.calories} Kcal</span>
                    </div>
                </div>
                <button class="btn-delete-saved" data-title="${recipe.title}">
                    <i class="fa-solid fa-trash"></i>
                </button>
            `;

            // Clicking item opens details
            div.addEventListener('click', (e) => {
                // If clicked delete button, don't open
                if (e.target.closest('.btn-delete-saved')) return;
                
                currentRecipe = recipe;
                displayRecipe(recipe);
                showScreen('recipe');
            });

            // Delete click event listener
            div.querySelector('.btn-delete-saved').addEventListener('click', (e) => {
                e.stopPropagation();
                const title = e.currentTarget.getAttribute('data-title');
                if (confirm(`Do you want to delete "${title}" from saved recipes?`)) {
                    deleteRecipe(title);
                }
            });

            container.appendChild(div);
        });
    }

    /* ==========================================================================
       6. PROFILE SETTINGS PERSISTENCE
       ========================================================================== */
    const selectGoal = document.getElementById('select-goal');
    const selectDiet = document.getElementById('select-diet');
    const selectLevel = document.getElementById('select-level');

    function loadProfileSettings() {
        const settings = JSON.parse(localStorage.getItem('fit_in_home_profile')) || {
            goal: 'emagrecimento',
            diet: 'nenhuma',
            level: 'iniciante'
        };
        selectGoal.value = settings.goal;
        selectDiet.value = settings.diet;
        selectLevel.value = settings.level;
    }

    function saveProfileSettings() {
        const settings = {
            goal: selectGoal.value,
            diet: selectDiet.value,
            level: selectLevel.value
        };
        localStorage.setItem('fit_in_home_profile', JSON.stringify(settings));
    }

    selectGoal.addEventListener('change', saveProfileSettings);
    selectDiet.addEventListener('change', saveProfileSettings);
    selectLevel.addEventListener('change', saveProfileSettings);

    /* ==========================================================================
       7. WATER TRACKER & AVATAR CUSTOMIZATION
       ========================================================================== */
    let waterState = {
        date: new Date().toDateString(),
        consumed: 0,
        goal: 70, // default target 70 oz
        gender: 'male',
        skin: 'branco',
        color: 'blue'
    };

    const skinColors = {
        branco: '#fcd3ba',
        pardo: '#c68642',
        indio: '#d67c53',
        negro: '#5c3818',
        amarelo: '#f5e1c8'
    };

    const clothingColors = {
        blue: '#38bdf8',
        green: '#a3e635',
        purple: '#c084fc',
        grey: '#4b5563'
    };

    function loadWaterState() {
        const saved = JSON.parse(localStorage.getItem('fit_in_home_water'));
        const today = new Date().toDateString();
        if (saved) {
            if (saved.date === today) {
                waterState = saved;
            } else {
                // New day! Keep customization and goal, reset consumption
                waterState = {
                    ...saved,
                    date: today,
                    consumed: 0
                };
                saveWaterState();
            }
        } else {
            saveWaterState();
        }
    }

    function saveWaterState() {
        localStorage.setItem('fit_in_home_water', JSON.stringify(waterState));

        // Save current daily percentage to history
        const now = new Date();
        const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const percent = Math.min(100, Math.round((waterState.consumed / waterState.goal) * 100));

        const history = JSON.parse(localStorage.getItem('fit_in_home_water_history')) || {};
        history[key] = percent;
        localStorage.setItem('fit_in_home_water_history', JSON.stringify(history));
    }

    function renderAvatar() {
        const imgWeak = document.getElementById('avatar-img-weak');
        const imgHealthy = document.getElementById('avatar-img-healthy');
        const clipper = document.getElementById('avatar-healthy-clipper');
        if (!imgWeak || !imgHealthy || !clipper) return;

        // 1. Update source image depending on gender selection
        const imgSrc = waterState.gender === 'male' ? 'assets/avatar_male.jpg' : 'assets/avatar_female.jpg';
        if (imgWeak.getAttribute('src') !== imgSrc) {
            imgWeak.setAttribute('src', imgSrc);
        }
        if (imgHealthy.getAttribute('src') !== imgSrc) {
            imgHealthy.setAttribute('src', imgSrc);
        }

        // 2. Set the vertical hydration fill height (rises from bottom to top)
        const percent = Math.min(100, Math.max(0, (waterState.consumed / waterState.goal) * 100));
        clipper.style.height = `${percent}%`;

        // 3. Build interactive customization filters using CSS filters on the healthy image
        let filterStr = '';
        if (waterState.skin === 'pardo') {
            filterStr += ' sepia(0.3) brightness(0.8) contrast(1.1)';
        } else if (waterState.skin === 'indio') {
            filterStr += ' sepia(0.2) saturate(1.4) hue-rotate(-15deg) brightness(0.85)';
        } else if (waterState.skin === 'negro') {
            filterStr += ' sepia(0.4) brightness(0.55) contrast(1.2)';
        } else if (waterState.skin === 'amarelo') {
            filterStr += ' sepia(0.1) saturate(1.2) brightness(1.02)';
        }

        // Clothing shifts depending on selected color
        if (waterState.color === 'green') {
            filterStr += waterState.gender === 'male' ? ' hue-rotate(90deg)' : ' hue-rotate(240deg)';
        } else if (waterState.color === 'pink') {
            filterStr += waterState.gender === 'male' ? ' hue-rotate(180deg)' : '';
        } else if (waterState.color === 'blue') {
            filterStr += waterState.gender === 'male' ? '' : ' hue-rotate(180deg)';
        } else if (waterState.color === 'purple') {
            filterStr += waterState.gender === 'male' ? ' hue-rotate(130deg)' : ' hue-rotate(-60deg)';
        } else if (waterState.color === 'grey') {
            filterStr += ' saturate(0.2) brightness(0.9)';
        }

        imgHealthy.style.filter = filterStr;
    }

    function renderWaterCalendar() {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();

        const monthsEn = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];

        const lbl = document.getElementById('calendar-month-year');
        if (lbl) {
            lbl.textContent = `${monthsEn[currentMonth]} ${currentYear}`;
        }

        const grid = document.getElementById('water-calendar-grid');
        if (!grid) return;
        grid.innerHTML = '';

        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();

        // Empty cells for weekday offset
        for (let i = 0; i < firstDayIndex; i++) {
            const emptyCell = document.createElement('div');
            emptyCell.style.width = '28px';
            emptyCell.style.height = '28px';
            grid.appendChild(emptyCell);
        }

        const history = JSON.parse(localStorage.getItem('fit_in_home_water_history')) || {};
        const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

        for (let day = 1; day <= daysInMonth; day++) {
            const dayStr = String(day).padStart(2, '0');
            const monthStr = String(currentMonth + 1).padStart(2, '0');
            const dateKey = `${currentYear}-${monthStr}-${dayStr}`;

            const dayCell = document.createElement('div');
            dayCell.textContent = day;
            dayCell.style.width = '28px';
            dayCell.style.height = '28px';
            dayCell.style.borderRadius = '50%';
            dayCell.style.display = 'flex';
            dayCell.style.alignItems = 'center';
            dayCell.style.justifyContent = 'center';
            dayCell.style.fontSize = '0.75em';
            dayCell.style.fontWeight = 'bold';
            dayCell.style.transition = 'all 0.2s ease';

            if (dateKey > todayKey) {
                // Future days
                dayCell.style.border = '1px dashed rgba(255, 255, 255, 0.2)';
                dayCell.style.color = 'rgba(255, 255, 255, 0.3)';
            } else {
                // Today or past days
                const pct = history[dateKey] !== undefined ? history[dateKey] : 0;
                dayCell.setAttribute('title', `${monthsEn[currentMonth]} ${day}: ${pct}% hydrated`);
                dayCell.style.cursor = 'pointer';

                if (pct >= 100) {
                    dayCell.style.background = '#10b981'; // Green
                    dayCell.style.color = '#ffffff';
                } else if (pct > 0) {
                    dayCell.style.background = '#f59e0b'; // Orange
                    dayCell.style.color = '#ffffff';
                } else {
                    dayCell.style.background = 'rgba(239, 68, 68, 0.2)'; // Faded Red
                    dayCell.style.border = '1px solid #ef4444';
                    dayCell.style.color = '#ef4444';
                }
            }

            grid.appendChild(dayCell);
        }
    }

    function initWaterScreen() {
        loadWaterState();

        // Update UI Text elements
        const progressLbl = document.getElementById('water-progress-lbl');
        const remainingLbl = document.getElementById('water-remaining-lbl');
        const percentLbl = document.getElementById('water-percent-lbl');
        const fillBar = document.getElementById('water-progress-bar-fill');

        if (progressLbl && remainingLbl && percentLbl && fillBar) {
            const percent = Math.min(100, Math.max(0, (waterState.consumed / waterState.goal) * 100));
            const remaining = Math.max(0, waterState.goal - waterState.consumed);

            progressLbl.innerHTML = `${waterState.consumed} <span style="font-size: 0.5em; color: var(--text-muted); font-weight: normal;">/ ${waterState.goal} oz</span>`;
            remainingLbl.textContent = remaining > 0 ? `${remaining} oz remaining` : "Goal reached! 🎉";
            percentLbl.textContent = `${Math.round(percent)}%`;
            fillBar.style.width = `${percent}%`;
        }

        renderAvatar();
        renderWaterCalendar();

        // Update active dots and toggle buttons in UI
        const btnMale = document.getElementById('btn-gender-male');
        const btnFemale = document.getElementById('btn-gender-female');
        if (btnMale && btnFemale) {
            if (waterState.gender === 'male') {
                btnMale.classList.add('active-toggle');
                btnFemale.classList.remove('active-toggle');
            } else {
                btnFemale.classList.add('active-toggle');
                btnMale.classList.remove('active-toggle');
            }
        }

        document.querySelectorAll('.skin-dot').forEach(btn => {
            if (btn.getAttribute('data-skin') === waterState.skin) {
                btn.classList.add('active-dot');
            } else {
                btn.classList.remove('active-dot');
            }
        });

        document.querySelectorAll('.clothes-dot').forEach(btn => {
            if (btn.getAttribute('data-color') === waterState.color) {
                btn.classList.add('active-dot');
            } else {
                btn.classList.remove('active-dot');
            }
        });
    }

    // Set up water element event listeners
    const btnMale = document.getElementById('btn-gender-male');
    const btnFemale = document.getElementById('btn-gender-female');
    if (btnMale && btnFemale) {
        btnMale.addEventListener('click', () => {
            waterState.gender = 'male';
            saveWaterState();
            initWaterScreen();
        });
        btnFemale.addEventListener('click', () => {
            waterState.gender = 'female';
            saveWaterState();
            initWaterScreen();
        });
    }

    document.querySelectorAll('.skin-dot').forEach(btn => {
        btn.addEventListener('click', (e) => {
            waterState.skin = e.currentTarget.getAttribute('data-skin');
            saveWaterState();
            initWaterScreen();
        });
    });

    document.querySelectorAll('.clothes-dot').forEach(btn => {
        btn.addEventListener('click', (e) => {
            waterState.color = e.currentTarget.getAttribute('data-color');
            saveWaterState();
            initWaterScreen();
        });
    });

    // Logging buttons
    document.querySelectorAll('.btn-log-water').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const amount = parseInt(e.currentTarget.getAttribute('data-amount'), 10);
            waterState.consumed += amount;
            saveWaterState();
            initWaterScreen();
        });
    });

    const btnResetWater = document.getElementById('btn-reset-water');
    if (btnResetWater) {
        btnResetWater.addEventListener('click', () => {
            if (confirm("Are you sure you want to reset today's water intake?")) {
                waterState.consumed = 0;
                saveWaterState();
                initWaterScreen();
            }
        });
    }

    // Goal Calculator button
    const btnCalcWater = document.getElementById('btn-calc-water');
    if (btnCalcWater) {
        btnCalcWater.addEventListener('click', () => {
            const weightInput = document.getElementById('water-weight-input');
            const heightInput = document.getElementById('water-height-input');
            if (weightInput && heightInput) {
                const weight = parseFloat(weightInput.value);
                const height = parseFloat(heightInput.value);

                if (!weight || weight <= 0) {
                    alert('Please enter a valid weight.');
                    return;
                }

                // Standard US dietitian formula: weight (lbs) / 2 = ideal oz!
                const idealGoal = Math.round(weight / 2);
                waterState.goal = idealGoal;
                saveWaterState();
                initWaterScreen();
                alert(`Calculation Completed!\nYour ideal daily water target was set to: ${idealGoal} oz.`);
                
                weightInput.value = '';
                heightInput.value = '';
            }
        });
    }

    loadProfileSettings(); // Prefill on load
});
