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
                loginError.textContent = 'Preencha todos os campos.';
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
                    throw new Error('Credenciais incorretas');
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
                    loginError.textContent = data.error || 'E-mail ou senha incorretos.';
                    loginError.classList.remove('d-none');
                }
            })
            .catch(err => {
                console.warn('Erro ao conectar ao servidor. Tentando validação offline...', err);
                // Fallback to local dev login
                if (email.toLowerCase() === 'casal@fitemcasa.com' && password === 'fitemcasa') {
                    localStorage.setItem('isLoggedIn', 'true');
                    localStorage.setItem('userEmail', email.toLowerCase());
                    screenLogin.classList.add('d-none');
                    loginError.classList.add('d-none');
                    showScreen('home');
                } else {
                    loginError.textContent = 'E-mail ou senha incorretos.';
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
                msgError.textContent = 'Erro: Usuário não identificado. Recarregue a página.';
                msgError.classList.remove('d-none');
                return;
            }

            if (newPassword.length < 6) {
                msgError.textContent = 'A nova senha deve ter no mínimo 6 caracteres.';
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
                    msgSuccess.textContent = 'Senha atualizada com sucesso!';
                    msgSuccess.classList.remove('d-none');
                    msgError.classList.add('d-none');
                    formChangePassword.reset();
                } else {
                    msgError.textContent = data.error || 'Erro ao alterar a senha.';
                    msgError.classList.remove('d-none');
                    msgSuccess.classList.add('d-none');
                }
            })
            .catch(err => {
                console.error('Erro ao conectar ao servidor:', err);
                msgError.textContent = 'Erro ao conectar ao servidor. Tente novamente mais tarde.';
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
            avatarDisplayContent.innerHTML = `<img src="${storedPic}" alt="Foto de perfil">`;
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
                    alert('Por favor, selecione uma imagem válida.');
                    return;
                }

                const reader = new FileReader();
                reader.onload = (event) => {
                    const base64Data = event.target.result;
                    
                    try {
                        localStorage.setItem('profile_picture', base64Data);
                        if (avatarDisplayContent) {
                            avatarDisplayContent.innerHTML = `<img src="${base64Data}" alt="Foto de perfil">`;
                        }
                    } catch (e) {
                        alert('A imagem selecionada é muito grande. Escolha uma foto menor (até 2MB).');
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
            alert('Este ingrediente já está selecionado!');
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
       3. API INTEGRATION (GEMINI 1.5 FLASH CALLS)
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
            console.error('Falha ao obter status do limite:', error);
            apiStatus.classList.remove('online');
            statusText.textContent = 'Modo Offline';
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
                    level: level
                })
            });
            
            const data = await res.json();
            
            if (!res.ok) {
                throw new Error(data.error || 'Erro desconhecido');
            }
            
            currentRecipe = data.recipe;
            
            // Render recipe details on Screen 2
            displayRecipe(currentRecipe);
            
            // Update limits
            updateLimitStatus();
            
            // Switch screen
            showScreen('recipe');
            
        } catch (error) {
            alert(`⚠️ Erro: ${error.message}\nVocê já gerou 5 receitas hoje ou sua chave não está configurada.`);
        } finally {
            appLoader.classList.add('d-none');
        }
    });

    function displayRecipe(recipe) {
        // Elements
        document.getElementById('r-title').textContent = recipe.titulo;
        document.getElementById('r-time').textContent = recipe.tempo_preparo;
        document.getElementById('r-kcal').textContent = recipe.calorias;
        document.getElementById('r-kcal-highlight').textContent = recipe.calorias;
        
        document.getElementById('macro-prot').textContent = recipe.macros.proteina;
        document.getElementById('macro-carb').textContent = recipe.macros.carboidrato;
        document.getElementById('macro-fat').textContent = recipe.macros.gordura;

        // Ingredients Used list
        const ingredientsContainer = document.getElementById('r-ingredients');
        ingredientsContainer.innerHTML = '';
        recipe.ingredientes_utilizados.forEach(item => {
            const li = document.createElement('li');
            li.textContent = item;
            ingredientsContainer.appendChild(li);
        });

        // Steps List
        const stepsContainer = document.getElementById('r-steps');
        stepsContainer.innerHTML = '';
        recipe.modo_preparo.forEach(step => {
            const li = document.createElement('li');
            li.textContent = step;
            stepsContainer.appendChild(li);
        });

        // Setup timer initial value
        initTimer(recipe.tempo_preparo);

        // Check if already favorited
        const saved = getSavedRecipes();
        const isAlreadySaved = saved.some(item => item.titulo === recipe.titulo);
        const btnSave = document.getElementById('btn-save-recipe');
        
        if (isAlreadySaved) {
            btnSave.innerHTML = '<i class="fa-solid fa-check"></i> Receita Salva';
            btnSave.setAttribute('disabled', 'true');
        } else {
            btnSave.innerHTML = '<i class="fa-solid fa-bookmark"></i> Salvar esta Receita';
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
            btnTimerToggle.innerHTML = '<i class="fa-solid fa-play"></i> Continuar';
            timerCircle.classList.remove('running');
        } else {
            // Start
            if (totalSeconds <= 0) return;
            timerCircle.classList.add('running');
            btnTimerToggle.innerHTML = '<i class="fa-solid fa-pause"></i> Pausar';
            
            timerInterval = setInterval(() => {
                totalSeconds--;
                updateTimerDisplay();
                
                if (totalSeconds <= 0) {
                    clearInterval(timerInterval);
                    timerInterval = null;
                    btnTimerToggle.innerHTML = '<i class="fa-solid fa-circle-check"></i> Pronto!';
                    timerCircle.classList.remove('running');
                    alert('⏰ Sua receita rápida está pronta! Bom apetite!');
                }
            }, 1000);
        }
    }

    function resetTimer() {
        clearInterval(timerInterval);
        timerInterval = null;
        btnTimerToggle.innerHTML = '<i class="fa-solid fa-play"></i> Iniciar';
        timerCircle.classList.remove('running');
    }

    btnTimerToggle.addEventListener('click', toggleTimer);
    btnTimerReset.addEventListener('click', () => {
        if (currentRecipe) {
            initTimer(currentRecipe.tempo_preparo);
        }
    });

    /* ==========================================================================
       5. LOCALSTORAGE FAVORITES LOGIC
       ========================================================================== */
    const btnSaveRecipe = document.getElementById('btn-save-recipe');
    
    function getSavedRecipes() {
        const data = localStorage.getItem('fit_em_casa_saved');
        return data ? JSON.parse(data) : [];
    }

    function saveRecipe(recipe) {
        const saved = getSavedRecipes();
        // Avoid duplicates
        if (!saved.some(item => item.titulo === recipe.titulo)) {
            saved.push(recipe);
            localStorage.setItem('fit_em_casa_saved', JSON.stringify(saved));
        }
    }

    function deleteRecipe(title) {
        let saved = getSavedRecipes();
        saved = saved.filter(item => item.titulo !== title);
        localStorage.setItem('fit_em_casa_saved', JSON.stringify(saved));
        renderSavedRecipes();
    }

    btnSaveRecipe.addEventListener('click', () => {
        if (currentRecipe) {
            saveRecipe(currentRecipe);
            btnSaveRecipe.innerHTML = '<i class="fa-solid fa-check"></i> Receita Salva';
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
                    <h4>${recipe.titulo}</h4>
                    <div class="saved-meta">
                        <span><i class="fa-solid fa-clock"></i> ${recipe.tempo_preparo} min</span>
                        <span><i class="fa-solid fa-fire"></i> ${recipe.calorias} Kcal</span>
                    </div>
                </div>
                <button class="btn-delete-saved" data-title="${recipe.titulo}">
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
                if (confirm(`Deseja excluir "${title}" das receitas salvas?`)) {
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
        const settings = JSON.parse(localStorage.getItem('fit_em_casa_profile')) || {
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
        localStorage.setItem('fit_em_casa_profile', JSON.stringify(settings));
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
        goal: 2000,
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
        pink: '#f87171',
        purple: '#c084fc',
        g    function loadWaterState() {
        const saved = JSON.parse(localStorage.getItem('fit_em_casa_water'));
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
        localStorage.setItem('fit_em_casa_water', JSON.stringify(waterState));

        // Save current daily percentage to history
        const now = new Date();
        const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const percent = Math.min(100, Math.round((waterState.consumed / waterState.goal) * 100));

        const history = JSON.parse(localStorage.getItem('fit_em_casa_water_history')) || {};
        history[key] = percent;
        localStorage.setItem('fit_em_casa_water_history', JSON.stringify(history));
    }

    function renderAvatar() {
        const box = document.getElementById('avatar-display-box');
        if (!box) return;

        const skinHex = skinColors[waterState.skin] || skinColors.branco;
        const clothesHex = clothingColors[waterState.color] || clothingColors.blue;
        const percent = Math.min(100, Math.max(0, (waterState.consumed / waterState.goal) * 100));
        const rectY = 200 - (percent * 2);
        const rectHeight = percent * 2;

        let svgHtml = '';

        if (waterState.gender === 'male') {
            svgHtml = `
            <svg viewBox="0 0 100 200" width="120" height="200" xmlns="http://www.w3.org/2000/svg" style="width:100%; height:100%;">
              <defs>
                <clipPath id="water-clip-male">
                  <rect id="clip-rect-male" x="0" y="${rectY}" width="100" height="${rectHeight}" style="transition: y 0.4s ease, height 0.4s ease;" />
                </clipPath>
              </defs>
              
              <!-- WEAK AVATAR (Grayscale/Unhealthy) -->
              <g opacity="0.35" style="filter: saturate(30%) brightness(80%);">
                <!-- Hair -->
                <path d="M 33 22 C 30 14, 70 14, 67 22 C 70 26, 68 30, 65 30 C 60 25, 40 25, 35 30 C 32 30, 30 26, 33 22 Z" fill="#475569" />
                <!-- Head -->
                <ellipse cx="50" cy="30" rx="14" ry="16" fill="#e2e8f0" />
                <!-- Neck -->
                <rect x="46" y="44" width="8" height="10" rx="2" fill="#e2e8f0" />
                <!-- Torso (Shirt) -->
                <path d="M 36 54 L 64 54 C 68 62, 65 80, 63 110 L 37 110 C 35 80, 32 62, 36 54 Z" fill="#64748b" />
                <path d="M 36 54 C 38 48, 42 46, 44 54 Z" fill="#64748b" />
                <path d="M 64 54 C 62 48, 58 46, 56 54 Z" fill="#64748b" />
                <!-- Left Arm -->
                <path d="M 32 54 C 20 62, 14 74, 18 96 C 21 98, 26 95, 25 88 C 23 80, 26 70, 33 64 Z" fill="#e2e8f0" />
                <!-- Right Arm -->
                <path d="M 68 54 C 80 62, 86 74, 82 96 C 79 98, 74 95, 75 88 C 77 80, 74 70, 67 64 Z" fill="#e2e8f0" />
                <!-- Shorts -->
                <path d="M 35 110 L 65 110 L 67 138 C 67 142, 52 142, 51 138 L 50 120 L 49 138 C 48 142, 33 142, 33 138 Z" fill="#475569" />
                <!-- Left Leg -->
                <path d="M 37 138 C 36 155, 34 172, 38 190 L 46 190 C 47 172, 45 155, 45 138 Z" fill="#e2e8f0" />
                <!-- Right Leg -->
                <path d="M 55 138 C 55 155, 53 172, 54 190 L 62 190 C 64 172, 62 155, 63 138 Z" fill="#e2e8f0" />
                <!-- Shoes -->
                <path d="M 34 190 L 47 190 C 48 194, 33 198, 33 194 Z" fill="#334155" />
                <rect x="33" y="196" width="15" height="4" rx="1" fill="#cbd5e1" />
                <path d="M 53 190 L 66 190 C 67 194, 52 198, 52 194 Z" fill="#334155" />
                <rect x="52" y="196" width="15" height="4" rx="1" fill="#cbd5e1" />
                <!-- Weak face -->
                <path d="M 46 34 Q 50 31 54 34" stroke="#475569" stroke-width="1.8" fill="none" stroke-linecap="round" />
                <circle cx="44" cy="28" r="1.2" fill="#475569" />
                <circle cx="56" cy="28" r="1.2" fill="#475569" />
              </g>

              <!-- HEALTHY AVATAR (Full Color - Clipped by Hydration level) -->
              <g clip-path="url(#water-clip-male)">
                <!-- Hair -->
                <path d="M 33 22 C 30 14, 70 14, 67 22 C 70 26, 68 30, 65 30 C 60 25, 40 25, 35 30 C 32 30, 30 26, 33 22 Z" fill="#1e293b" />
                <!-- Head -->
                <ellipse cx="50" cy="30" rx="14" ry="16" fill="${skinHex}" />
                <!-- Neck -->
                <rect x="46" y="44" width="8" height="10" rx="2" fill="${skinHex}" />
                <!-- Torso (Shirt) -->
                <path d="M 36 54 L 64 54 C 68 62, 65 80, 63 110 L 37 110 C 35 80, 32 62, 36 54 Z" fill="${clothesHex}" />
                <path d="M 36 54 C 38 48, 42 46, 44 54 Z" fill="${clothesHex}" />
                <path d="M 64 54 C 62 48, 58 46, 56 54 Z" fill="${clothesHex}" />
                <!-- Left Arm -->
                <path d="M 32 54 C 20 62, 14 74, 18 96 C 21 98, 26 95, 25 88 C 23 80, 26 70, 33 64 Z" fill="${skinHex}" />
                <!-- Right Arm -->
                <path d="M 68 54 C 80 62, 86 74, 82 96 C 79 98, 74 95, 75 88 C 77 80, 74 70, 67 64 Z" fill="${skinHex}" />
                <!-- Shorts -->
                <path d="M 35 110 L 65 110 L 67 138 C 67 142, 52 142, 51 138 L 50 120 L 49 138 C 48 142, 33 142, 33 138 Z" fill="#1e293b" />
                <!-- Left Leg -->
                <path d="M 37 138 C 36 155, 34 172, 38 190 L 46 190 C 47 172, 45 155, 45 138 Z" fill="${skinHex}" />
                <!-- Right Leg -->
                <path d="M 55 138 C 55 155, 53 172, 54 190 L 62 190 C 64 172, 62 155, 63 138 Z" fill="${skinHex}" />
                <!-- Shoes -->
                <path d="M 34 190 L 47 190 C 48 194, 33 198, 33 194 Z" fill="${clothesHex}" />
                <rect x="33" y="196" width="15" height="4" rx="1" fill="#ffffff" />
                <path d="M 53 190 L 66 190 C 67 194, 52 198, 52 194 Z" fill="${clothesHex}" />
                <rect x="52" y="196" width="15" height="4" rx="1" fill="#ffffff" />
                <!-- Happy face -->
                <path d="M 45 32 Q 50 36 55 32" stroke="#1a202c" stroke-width="1.8" fill="none" stroke-linecap="round" />
                <circle cx="44" cy="28" r="1.2" fill="#1a202c" />
                <circle cx="56" cy="28" r="1.2" fill="#1a202c" />
                <circle cx="40" cy="31" r="2" fill="#ff8a80" opacity="0.6" />
                <circle cx="60" cy="31" r="2" fill="#ff8a80" opacity="0.6" />
              </g>
            </svg>`;
        } else {
            svgHtml = `
            <svg viewBox="0 0 100 200" width="120" height="200" xmlns="http://www.w3.org/2000/svg" style="width:100%; height:100%;">
              <defs>
                <clipPath id="water-clip-female">
                  <rect id="clip-rect-female" x="0" y="${rectY}" width="100" height="${rectHeight}" style="transition: y 0.4s ease, height 0.4s ease;" />
                </clipPath>
              </defs>
              
              <!-- WEAK AVATAR (Grayscale/Unhealthy) -->
              <g opacity="0.35" style="filter: saturate(30%) brightness(80%);">
                <!-- Hair -->
                <path d="M 35 23 C 32 15, 68 15, 65 23 C 68 25, 66 28, 62 28 C 57 24, 43 24, 38 28 C 34 28, 32 25, 35 23 Z" fill="#475569" />
                <path d="M 62 23 C 74 23, 82 35, 78 50 C 74 44, 66 32, 62 23 Z" fill="#475569" />
                <!-- Head -->
                <ellipse cx="50" cy="30" rx="13" ry="15" fill="#e2e8f0" />
                <!-- Neck -->
                <rect x="47" y="43" width="6" height="10" rx="1" fill="#e2e8f0" />
                <!-- Torso (Top) -->
                <path d="M 37 54 L 63 54 C 66 65, 64 82, 61 82 L 39 82 C 36 82, 34 65, 37 54 Z" fill="#64748b" />
                <path d="M 37 54 C 39 48, 41 46, 43 54 Z" fill="#64748b" />
                <path d="M 63 54 C 61 48, 59 46, 57 54 Z" fill="#64748b" />
                <!-- Waist -->
                <path d="M 40 82 L 60 82 C 59 90, 57 98, 55 98 L 45 98 C 43 98, 41 90, 40 82 Z" fill="#e2e8f0" />
                <!-- Left Arm -->
                <path d="M 35 54 C 25 60, 20 70, 24 92 C 27 94, 31 92, 30 86 C 28 78, 31 70, 36 62 Z" fill="#e2e8f0" />
                <!-- Right Arm -->
                <path d="M 65 54 C 75 60, 80 70, 76 92 C 73 94, 69 92, 70 86 C 72 78, 69 70, 64 62 Z" fill="#e2e8f0" />
                <!-- Leggings -->
                <path d="M 43 98 L 57 98 C 61 106, 62 135, 62 190 L 53 190 C 53 150, 52 140, 50 140 C 48 140, 47 150, 47 190 L 38 190 C 38 135, 39 106, 43 98 Z" fill="#475569" />
                <!-- Shoes -->
                <path d="M 36 190 L 48 190 C 49 194, 35 198, 35 194 Z" fill="#334155" />
                <rect x="35" y="196" width="14" height="4" rx="1" fill="#cbd5e1" />
                <path d="M 52 190 L 64 190 C 65 194, 51 198, 51 194 Z" fill="#334155" />
                <rect x="51" y="196" width="14" height="4" rx="1" fill="#cbd5e1" />
                <!-- Weak face -->
                <path d="M 46 34 Q 50 31 54 34" stroke="#475569" stroke-width="1.8" fill="none" stroke-linecap="round" />
                <circle cx="44" cy="28" r="1.2" fill="#475569" />
                <circle cx="56" cy="28" r="1.2" fill="#475569" />
              </g>

              <!-- HEALTHY AVATAR (Full Color - Clipped by Hydration level) -->
              <g clip-path="url(#water-clip-female)">
                <!-- Hair -->
                <path d="M 35 23 C 32 15, 68 15, 65 23 C 68 25, 66 28, 62 28 C 57 24, 43 24, 38 28 C 34 28, 32 25, 35 23 Z" fill="#1a202c" />
                <path d="M 62 23 C 74 23, 82 35, 78 50 C 74 44, 66 32, 62 23 Z" fill="#1a202c" />
                <circle cx="62" cy="23" r="3" fill="${clothesHex}" />
                <!-- Head -->
                <ellipse cx="50" cy="30" rx="13" ry="15" fill="${skinHex}" />
                <!-- Neck -->
                <rect x="47" y="43" width="6" height="10" rx="1" fill="${skinHex}" />
                <!-- Torso (Top) -->
                <path d="M 37 54 L 63 54 C 66 65, 64 82, 61 82 L 39 82 C 36 82, 34 65, 37 54 Z" fill="${clothesHex}" />
                <path d="M 37 54 C 39 48, 41 46, 43 54 Z" fill="${clothesHex}" />
                <path d="M 63 54 C 61 48, 59 46, 57 54 Z" fill="${clothesHex}" />
                <!-- Waist -->
                <path d="M 40 82 L 60 82 C 59 90, 57 98, 55 98 L 45 98 C 43 98, 41 90, 40 82 Z" fill="${skinHex}" />
                <!-- Left Arm -->
                <path d="M 35 54 C 25 60, 20 70, 24 92 C 27 94, 31 92, 30 86 C 28 78, 31 70, 36 62 Z" fill="${skinHex}" />
                <!-- Right Arm -->
                <path d="M 65 54 C 75 60, 80 70, 76 92 C 73 94, 69 92, 70 86 C 72 78, 69 70, 64 62 Z" fill="${skinHex}" />
                <!-- Leggings -->
                <path d="M 43 98 L 57 98 C 61 106, 62 135, 62 190 L 53 190 C 53 150, 52 140, 50 140 C 48 140, 47 150, 47 190 L 38 190 C 38 135, 39 106, 43 98 Z" fill="#1e293b" />
                <!-- Shoes -->
                <path d="M 36 190 L 48 190 C 49 194, 35 198, 35 194 Z" fill="${clothesHex}" />
                <rect x="35" y="196" width="14" height="4" rx="1" fill="#ffffff" />
                <path d="M 52 190 L 64 190 C 65 194, 51 198, 51 194 Z" fill="${clothesHex}" />
                <rect x="51" y="196" width="14" height="4" rx="1" fill="#ffffff" />
                <!-- Happy face -->
                <path d="M 45 32 Q 50 36 55 32" stroke="#1a202c" stroke-width="1.8" fill="none" stroke-linecap="round" />
                <circle cx="44" cy="28" r="1.2" fill="#1a202c" />
                <circle cx="56" cy="28" r="1.2" fill="#1a202c" />
                <circle cx="40" cy="31" r="2.2" fill="#ff8a80" opacity="0.65" />
                <circle cx="60" cy="31" r="2.2" fill="#ff8a80" opacity="0.65" />
              </g>
            </svg>`;
        }

        box.innerHTML = svgHtml;
    }

    function renderWaterCalendar() {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();

        const monthsPt = [
            'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
            'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
        ];

        const lbl = document.getElementById('calendar-month-year');
        if (lbl) {
            lbl.textContent = `${monthsPt[currentMonth]} ${currentYear}`;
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

        const history = JSON.parse(localStorage.getItem('fit_em_casa_water_history')) || {};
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
                dayCell.setAttribute('title', `${day} de ${monthsPt[currentMonth]}: ${pct}% hidratado`);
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

            progressLbl.innerHTML = `${waterState.consumed} <span style="font-size: 0.5em; color: var(--text-muted); font-weight: normal;">/ ${waterState.goal} ml</span>`;
            remainingLbl.textContent = remaining > 0 ? `Faltam ${remaining} ml` : 'Meta de hoje batida! 🎉';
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
            if (confirm('Deseja realmente zerar o consumo de água de hoje?')) {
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
                    alert('Por favor, infoame um peso válido.');
                    return;
                }

                // Standard dietician formula: weight * 35 ml
                const idealGoal = Math.round(weight * 35);
                waterState.goal = idealGoal;
                saveWaterState();
                initWaterScreen();
                alert(`Cálculo Concluído!\nSua meta ideal diária de água foi definida para: ${idealGoal} ml.`);
                
                weightInput.value = '';
                heightInput.value = '';
            }
        });
    }

    loadProfileSettings(); // Prefill on load
});
