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
        profile: document.getElementById('screen-profile')
    };

    const navBtns = {
        home: document.getElementById('nav-btn-home'),
        saved: document.getElementById('nav-btn-saved'),
        profile: document.getElementById('nav-btn-profile')
    };

    function showScreen(screenId) {
        // Hide all screens
        Object.values(screens).forEach(screen => {
            screen.classList.add('d-none');
            screen.classList.remove('active');
        });
        
        // Show target screen
        screens[screenId].classList.remove('d-none');
        screens[screenId].classList.add('active');

        // Update tab buttons active class (if it corresponds to a tab)
        Object.keys(navBtns).forEach(key => {
            if (key === screenId) {
                navBtns[key].classList.add('active');
            } else {
                navBtns[key].classList.remove('active');
            }
        });
    }

    navBtns.home.addEventListener('click', () => showScreen('home'));
    navBtns.saved.addEventListener('click', () => {
        renderSavedRecipes();
        showScreen('saved');
    });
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

    loadProfileSettings(); // Prefill on load
});
