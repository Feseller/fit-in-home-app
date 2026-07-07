const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// Target directory in artifacts
const targetDir = 'C:\\Users\\User\\.gemini\\antigravity\\brain\\13139638-0e17-455b-92d7-23fb01ac5126';

const htmlEbook1 = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>Guia Fim do iFood</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
        
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        
        body {
            background-color: #050807;
            -webkit-print-color-adjust: exact;
        }
        
        .page {
            width: 210mm;
            height: 297mm;
            padding: 25mm 20mm;
            background: radial-gradient(circle at 80% 20%, rgba(16, 185, 129, 0.06) 0%, transparent 50%),
                        radial-gradient(circle at 20% 80%, rgba(249, 115, 22, 0.04) 0%, transparent 50%),
                        #0d1411;
            color: #ffffff;
            font-family: 'Plus Jakarta Sans', sans-serif;
            position: relative;
            page-break-after: always;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }
        
        /* Cover Page */
        .page.cover {
            justify-content: center;
            align-items: center;
            text-align: center;
            background: radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.12) 0%, transparent 60%),
                        radial-gradient(circle at 10% 10%, rgba(249, 115, 22, 0.08) 0%, transparent 50%),
                        #0d1411;
            padding: 30mm 20mm;
        }
        
        .cover-tag {
            background: rgba(16, 185, 129, 0.1);
            border: 1px solid rgba(16, 185, 129, 0.2);
            color: #10b981;
            padding: 6px 18px;
            border-radius: 50px;
            font-size: 0.8rem;
            font-weight: 700;
            letter-spacing: 0.15em;
            margin-bottom: 25px;
            text-transform: uppercase;
        }
        
        .cover h1 {
            font-family: 'Outfit', sans-serif;
            font-size: 3.5rem;
            font-weight: 800;
            line-height: 1.1;
            margin-bottom: 15px;
            background: linear-gradient(135deg, #ffffff 45%, #10b981 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        
        .cover-divider {
            width: 80px;
            height: 4px;
            background: #f97316;
            margin: 20px auto;
            border-radius: 2px;
        }
        
        .cover p {
            font-size: 1.15rem;
            color: #a7f3d0;
            max-width: 450px;
            line-height: 1.5;
            margin-bottom: 40px;
        }
        
        .cover-footer {
            font-size: 0.85rem;
            color: #9ca3af;
            letter-spacing: 0.05em;
            font-family: 'Outfit', sans-serif;
        }
        
        /* Content Page */
        .page-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1px solid rgba(255, 255, 255, 0.05);
            padding-bottom: 12px;
            margin-bottom: 20px;
        }
        
        .page-header span {
            font-size: 0.75rem;
            font-weight: 700;
            letter-spacing: 0.1em;
            color: #10b981;
            text-transform: uppercase;
        }
        
        .page-header .brand {
            color: #ffffff;
            font-family: 'Outfit', sans-serif;
        }
        
        .page-content {
            flex-grow: 1;
            display: flex;
            flex-direction: column;
        }
        
        .page-title {
            font-family: 'Outfit', sans-serif;
            font-size: 2rem;
            font-weight: 800;
            margin-bottom: 20px;
            color: #ffffff;
            line-height: 1.2;
        }
        
        .page-title span {
            color: #f97316;
        }
        
        p.intro-text {
            font-size: 0.95rem;
            line-height: 1.6;
            color: #d1d5db;
            margin-bottom: 20px;
        }
        
        .highlight-box {
            background: rgba(249, 115, 22, 0.06);
            border-left: 4px solid #f97316;
            padding: 16px 20px;
            border-radius: 0 12px 12px 0;
            margin-bottom: 25px;
        }
        
        .highlight-box p {
            font-size: 0.9rem;
            line-height: 1.5;
            color: #fca5a5;
            font-style: italic;
        }
        
        .grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 25px;
        }
        
        .card {
            background: rgba(255, 255, 255, 0.02);
            border: 1px solid rgba(255, 255, 255, 0.05);
            padding: 20px;
            border-radius: 16px;
        }
        
        .card h3 {
            font-family: 'Outfit', sans-serif;
            font-size: 1.1rem;
            margin-bottom: 10px;
            color: #10b981;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        
        .card p {
            font-size: 0.82rem;
            line-height: 1.5;
            color: #9ca3af;
        }
        
        .step-list {
            margin-bottom: 25px;
        }
        
        .step-item {
            display: flex;
            gap: 15px;
            margin-bottom: 15px;
            background: rgba(255, 255, 255, 0.01);
            padding: 15px;
            border-radius: 12px;
            border: 1px solid rgba(255, 255, 255, 0.03);
        }
        
        .step-num {
            background: #f97316;
            color: #ffffff;
            width: 28px;
            height: 28px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
            font-size: 0.9rem;
            flex-shrink: 0;
        }
        
        .step-desc h4 {
            font-size: 0.92rem;
            font-weight: 700;
            color: #ffffff;
            margin-bottom: 4px;
        }
        
        .step-desc p {
            font-size: 0.82rem;
            line-height: 1.4;
            color: #9ca3af;
        }
        
        .recipe-box {
            background: rgba(16, 185, 129, 0.03);
            border: 1px solid rgba(16, 185, 129, 0.1);
            border-radius: 20px;
            padding: 20px;
            margin-bottom: 20px;
        }
        
        .recipe-header {
            display: flex;
            justify-content: space-between;
            margin-bottom: 12px;
            border-bottom: 1px dashed rgba(16, 185, 129, 0.2);
            padding-bottom: 10px;
        }
        
        .recipe-header h3 {
            font-family: 'Outfit', sans-serif;
            font-size: 1.2rem;
            color: #10b981;
        }
        
        .recipe-meta {
            font-size: 0.8rem;
            color: #f97316;
            font-weight: 700;
        }
        
        .recipe-body {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
        }
        
        .recipe-col h5 {
            font-size: 0.8rem;
            color: #ffffff;
            margin-bottom: 8px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        
        .recipe-col ul, .recipe-col ol {
            padding-left: 15px;
            font-size: 0.78rem;
            color: #9ca3af;
            line-height: 1.4;
        }
        
        .recipe-col li {
            margin-bottom: 6px;
        }
        
        .page-footer {
            border-top: 1px solid rgba(255, 255, 255, 0.05);
            padding-top: 12px;
            display: flex;
            justify-content: space-between;
            font-size: 0.75rem;
            color: #9ca3af;
        }
    </style>
</head>
<body>

    <!-- PAGE 1: COVER -->
    <div class="page cover">
        <div class="cover-tag">BÔNUS EXCLUSIVO FIT EM CASA</div>
        <h1>Fim do iFood</h1>
        <div class="cover-divider"></div>
        <p>O método prático para casais economizarem até R$ 800 por mês cozinhando receitas saudáveis em menos de 10 minutos.</p>
        <div class="cover-footer">Editora Fit em Casa &copy; 2026</div>
    </div>

    <!-- PAGE 2: O CUSTO INVISÍVEL -->
    <div class="page">
        <div class="page-header">
            <span>Capítulo 1: O Custo do Delivery</span>
            <span class="brand">FIT EM CASA</span>
        </div>
        <div class="page-content">
            <h2 class="page-title">O Custo Invisível do <span>iFood</span></h2>
            <p class="intro-text">
                Pedir delivery tornou-se o hábito padrão de casais modernos após dias exaustivos de trabalho. No entanto, o que parece praticidade esconde uma drenagem financeira massiva e um prejuízo silencioso à saúde do casal.
            </p>
            
            <div class="highlight-box">
                <p>
                    "Um casal que pede iFood apenas 4 vezes por semana gasta, em média, de R$ 600 a R$ 900 por mês, sem contar taxas de entrega e gorjetas."
                </p>
            </div>
            
            <div class="grid-2">
                <div class="card">
                    <h3><i class="fa-solid fa-wallet"></i> Impacto Financeiro</h3>
                    <p>Substituir metade dos deliveries por jantares rápidos em casa gera uma economia líquida suficiente para pagar viagens de férias e investimentos do casal anualmente.</p>
                </div>
                <div class="card">
                    <h3><i class="fa-solid fa-heart-pulse"></i> Impacto na Saúde</h3>
                    <p>Refeições de restaurantes contêm em média 3x mais sódio e gorduras saturadas refinadas do que pratos caseiros, levando a letargia, ganho de peso e baixa energia.</p>
                </div>
            </div>
            
            <p class="intro-text">
                O objetivo deste guia não é proibir o iFood, mas torná-lo uma escolha de celebração consciente, e não um refúgio de conveniência motivado pelo cansaço do dia a dia.
            </p>
        </div>
        <div class="page-footer">
            <span>Guia Fim do iFood</span>
            <span>Página 2</span>
        </div>
    </div>

    <!-- PAGE 3: A REGRA DOS 10 MINUTOS -->
    <div class="page">
        <div class="page-header">
            <span>Capítulo 2: Cozinha Ágil</span>
            <span class="brand">FIT EM CASA</span>
        </div>
        <div class="page-content">
            <h2 class="page-title">A Regra de Ouro dos <span>10 Minutos</span></h2>
            <p class="intro-text">
                Cozinhar em casal não deve ser um fardo cansativo. O segredo para bater o iFood na velocidade e no sabor está no método de cozinha sincronizada e ágil.
            </p>
            
            <div class="step-list">
                <div class="step-item">
                    <div class="step-num">1</div>
                    <div class="step-desc">
                        <h4>Mise en Place Expresso</h4>
                        <p>Antes de ligar o fogo, separe todos os ingredientes na bancada. Picar e preparar enquanto cozinha é o principal gerador de estresse e atraso.</p>
                    </div>
                </div>
                <div class="step-item">
                    <div class="step-num">2</div>
                    <div class="step-desc">
                        <h4>Divisão Sincronizada de Tarefas</h4>
                        <p>O casal deve atuar em sintonia: enquanto um cuida do corte rápido e tempero, o outro gerencia a panela e faz a limpeza imediata das tábuas.</p>
                    </div>
                </div>
                <div class="step-item">
                    <div class="step-num">3</div>
                    <div class="step-desc">
                        <h4>Utensílios de Alta Performance</h4>
                        <p>Tenha uma boa frigideira antiaderente grande com tampa (essencial para grelhar e cozinhar no vapor ao mesmo tempo) e uma faca de chefe bem afiada.</p>
                    </div>
                </div>
            </div>
        </div>
        <div class="page-footer">
            <span>Guia Fim do iFood</span>
            <span>Página 3</span>
        </div>
    </div>

    <!-- PAGE 4: A DESPENSA INTELIGENTE -->
    <div class="page">
        <div class="page-header">
            <span>Capítulo 3: Ingredientes Salvadores</span>
            <span class="brand">FIT EM CASA</span>
        </div>
        <div class="page-content">
            <h2 class="page-title">Os Coringas da <span>Despensa</span></h2>
            <p class="intro-text">
                Para evitar a desculpa de "não ter nada na geladeira", sua despensa precisa de ingredientes estratégicos, saudáveis e com alta durabilidade que servem como base para refeições completas em instantes.
            </p>
            
            <div class="grid-2">
                <div class="card">
                    <h3>Proteínas Express</h3>
                    <p>• Ovos (essenciais e versáteis)<br>• Atum sólido ao natural em lata<br>• Peito de frango desfiado (congelado em porções de 150g)<br>• Queijo branco ou ricota fresca.</p>
                </div>
                <div class="card">
                    <h3>Bases de Carboidratos</h3>
                    <p>• Tapioca ou massa de rap10 integral<br>• Aveia em flocos finos<br>• Arroz agulhinha integral pré-cozido vácuo<br>• Macarrão integral de cozimento rápido (3 min).</p>
                </div>
                <div class="card">
                    <h3>Vegetais de Alta Durabilidade</h3>
                    <p>• Brócolis e couve-flor congelados<br>• Tomates cereja (duram mais na geladeira)<br>• Cenoura e abobrinha (fáceis de ralar)<br>• Molho de tomate rústico natural.</p>
                </div>
                <div class="card">
                    <h3>Temperos Aceleradores</h3>
                    <p>• Azeite de oliva extra virgem<br>• Alho picado em conserva natural<br>• Ervas secas (orégano, chimichurri)<br>• Páprica defumada e sal marinho.</p>
                </div>
            </div>
        </div>
        <div class="page-footer">
            <span>Guia Fim do iFood</span>
            <span>Página 4</span>
        </div>
    </div>

    <!-- PAGE 5: RECEITAS DE EMERGÊNCIA -->
    <div class="page">
        <div class="page-header">
            <span>Capítulo 4: Receitas Express</span>
            <span class="brand">FIT EM CASA</span>
        </div>
        <div class="page-content">
            <h2 class="page-title">Receitas de Emergência <span>(Fim do iFood)</span></h2>
            <p class="intro-text">
                Três pratos deliciosos e reconfortantes que ficam prontos em menos de 10 minutos e substituem qualquer desejo de pedir pizza ou hambúrguer.
            </p>
            
            <div class="recipe-box">
                <div class="recipe-header">
                    <h3>1. Shakshuka Exata de 10 Minutos</h3>
                    <span class="recipe-meta">7 MIN | 280 KCAL</span>
                </div>
                <div class="recipe-body">
                    <div class="recipe-col">
                        <h5>Ingredientes</h5>
                        <ul>
                            <li>4 ovos inteiros</li>
                            <li>1 lata de tomate pelado picado</li>
                            <li>1 colher de chá de azeite</li>
                            <li>Alho picado, sal e páprica</li>
                            <li>Folhas de manjericão fresco</li>
                        </ul>
                    </div>
                    <div class="recipe-col">
                        <h5>Modo de Preparo</h5>
                        <ol>
                            <li>Aqueça o azeite e doure o alho na frigideira.</li>
                            <li>Adicione o tomate pelado e os temperos. Mexa por 2 min.</li>
                            <li>Abra pequenos espaços no molho e quebre os ovos.</li>
                            <li>Tampe a frigideira por 4 min até as claras cozinharem. Sirva quente.</li>
                        </ol>
                    </div>
                </div>
            </div>

            <div class="recipe-box">
                <div class="recipe-header">
                    <h3>2. Crepioca Turbinada de Frango</h3>
                    <span class="recipe-meta">5 MIN | 340 KCAL</span>
                </div>
                <div class="recipe-body">
                    <div class="recipe-col">
                        <h5>Ingredientes</h5>
                        <ul>
                            <li>2 ovos + 4 colheres de tapioca</li>
                            <li>150g de frango cozido desfiado</li>
                            <li>2 colheres de creme de ricota light</li>
                            <li>Sal e orégano a gosto</li>
                        </ul>
                    </div>
                    <div class="recipe-col">
                        <h5>Modo de Preparo</h5>
                        <ol>
                            <li>Misture o ovo com a tapioca e uma pitada de sal.</li>
                            <li>Dobre a massa em uma frigideira antiaderente untada.</li>
                            <li>Doure dos dois lados e adicione o frango com creme de ricota.</li>
                            <li>Feche ao meio e deixe o queijo derreter por 1 min.</li>
                        </ol>
                    </div>
                </div>
            </div>
        </div>
        <div class="page-footer">
            <span>Guia Fim do iFood</span>
            <span>Página 5</span>
        </div>
    </div>

    <!-- PAGE 6: PLANO DE AÇÃO -->
    <div class="page">
        <div class="page-header">
            <span>Capítulo 5: O Plano de Ação</span>
            <span class="brand">FIT EM CASA</span>
        </div>
        <div class="page-content">
            <h2 class="page-title">O Plano de Ação do <span>Casal</span></h2>
            <p class="intro-text">
                Mudar um hábito exige estrutura. Use este cronograma prático para implementar o "Fim do iFood" na rotina de vocês a partir desta semana.
            </p>
            
            <div class="step-list">
                <div class="step-item">
                    <div class="step-num">A</div>
                    <div class="step-desc">
                        <h4>O "Dia do Estoque"</h4>
                        <p>Escolha um dia (geralmente domingo) para fazer as compras express descritas no Guia 2. Garantir os coringas na geladeira elimina 90% das decisões de pedir delivery.</p>
                    </div>
                </div>
                <div class="step-item">
                    <div class="step-num">B</div>
                    <div class="step-desc">
                        <h4>A Regra da Substituição</h4>
                        <p>Nas primeiras 2 semanas, não tente zerar o iFood. Defina apenas 2 dias críticos (ex: terça e quinta-feira) onde cozinhar juntos em 10 minutos será a lei.</p>
                    </div>
                </div>
                <div class="step-item">
                    <div class="step-num">C</div>
                    <div class="step-desc">
                        <h4>O Cofre do Casal</h4>
                        <p>Cada vez que deixarem de pedir um iFood, anotem o valor economizado em um bloco de notas. Use esse dinheiro acumulado no final do mês para um jantar especial presencial de alta qualidade.</p>
                    </div>
                </div>
            </div>
            
            <div class="highlight-box" style="margin-top: 10px; background: rgba(16, 185, 129, 0.05); border-left-color: #10b981;">
                <p style="color: #a7f3d0;">
                    Parabéns por darem este passo rumo a uma vida financeira saudável e um estilo de vida muito mais conectado e nutritivo a dois. Use o aplicativo Fit em Casa para guiar suas criações diárias!
                </p>
            </div>
        </div>
        <div class="page-footer">
            <span>Guia Fim do iFood</span>
            <span>Página 6</span>
        </div>
    </div>

</body>
</html>
`;

const htmlEbook2 = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>Lista de Compras do Casal Express</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
        
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        
        body {
            background-color: #050807;
            -webkit-print-color-adjust: exact;
        }
        
        .page {
            width: 210mm;
            height: 297mm;
            padding: 25mm 20mm;
            background: radial-gradient(circle at 80% 20%, rgba(16, 185, 129, 0.06) 0%, transparent 50%),
                        radial-gradient(circle at 20% 80%, rgba(249, 115, 22, 0.04) 0%, transparent 50%),
                        #0d1411;
            color: #ffffff;
            font-family: 'Plus Jakarta Sans', sans-serif;
            position: relative;
            page-break-after: always;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }
        
        /* Cover Page */
        .page.cover {
            justify-content: center;
            align-items: center;
            text-align: center;
            background: radial-gradient(circle at 50% 50%, rgba(249, 115, 22, 0.12) 0%, transparent 60%),
                        radial-gradient(circle at 90% 90%, rgba(16, 185, 129, 0.08) 0%, transparent 50%),
                        #0d1411;
            padding: 30mm 20mm;
        }
        
        .cover-tag {
            background: rgba(249, 115, 22, 0.1);
            border: 1px solid rgba(249, 115, 22, 0.2);
            color: #f97316;
            padding: 6px 18px;
            border-radius: 50px;
            font-size: 0.8rem;
            font-weight: 700;
            letter-spacing: 0.15em;
            margin-bottom: 25px;
            text-transform: uppercase;
        }
        
        .cover h1 {
            font-family: 'Outfit', sans-serif;
            font-size: 3.2rem;
            font-weight: 800;
            line-height: 1.1;
            margin-bottom: 15px;
            background: linear-gradient(135deg, #ffffff 45%, #f97316 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        
        .cover-divider {
            width: 80px;
            height: 4px;
            background: #10b981;
            margin: 20px auto;
            border-radius: 2px;
        }
        
        .cover p {
            font-size: 1.15rem;
            color: #fed7aa;
            max-width: 450px;
            line-height: 1.5;
            margin-bottom: 40px;
        }
        
        .cover-footer {
            font-size: 0.85rem;
            color: #9ca3af;
            letter-spacing: 0.05em;
            font-family: 'Outfit', sans-serif;
        }
        
        /* Content Page */
        .page-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1px solid rgba(255, 255, 255, 0.05);
            padding-bottom: 12px;
            margin-bottom: 20px;
        }
        
        .page-header span {
            font-size: 0.75rem;
            font-weight: 700;
            letter-spacing: 0.1em;
            color: #f97316;
            text-transform: uppercase;
        }
        
        .page-header .brand {
            color: #ffffff;
            font-family: 'Outfit', sans-serif;
        }
        
        .page-content {
            flex-grow: 1;
            display: flex;
            flex-direction: column;
        }
        
        .page-title {
            font-family: 'Outfit', sans-serif;
            font-size: 2rem;
            font-weight: 800;
            margin-bottom: 20px;
            color: #ffffff;
            line-height: 1.2;
        }
        
        .page-title span {
            color: #10b981;
        }
        
        p.intro-text {
            font-size: 0.95rem;
            line-height: 1.6;
            color: #d1d5db;
            margin-bottom: 20px;
        }
        
        .grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 25px;
        }
        
        .card {
            background: rgba(255, 255, 255, 0.02);
            border: 1px solid rgba(255, 255, 255, 0.05);
            padding: 20px;
            border-radius: 16px;
        }
        
        .card h3 {
            font-family: 'Outfit', sans-serif;
            font-size: 1.1rem;
            margin-bottom: 10px;
            color: #f97316;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        
        .card p {
            font-size: 0.82rem;
            line-height: 1.5;
            color: #9ca3af;
        }
        
        /* Checklist Section */
        .checklist-box {
            background: rgba(255, 255, 255, 0.01);
            border: 1px solid rgba(255, 255, 255, 0.04);
            border-radius: 20px;
            padding: 24px;
            margin-bottom: 20px;
        }
        
        .checklist-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
        }
        
        .checklist-category h4 {
            font-family: 'Outfit', sans-serif;
            font-size: 1rem;
            color: #10b981;
            margin-bottom: 12px;
            border-bottom: 1px solid rgba(16, 185, 129, 0.15);
            padding-bottom: 6px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        
        .checklist-item {
            display: flex;
            align-items: center;
            gap: 10px;
            margin-bottom: 8px;
            font-size: 0.82rem;
            color: #d1d5db;
        }
        
        .checkbox-mock {
            width: 16px;
            height: 16px;
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 4px;
            flex-shrink: 0;
        }
        
        .page-footer {
            border-top: 1px solid rgba(255, 255, 255, 0.05);
            padding-top: 12px;
            display: flex;
            justify-content: space-between;
            font-size: 0.75rem;
            color: #9ca3af;
        }
    </style>
</head>
<body>

    <!-- PAGE 1: COVER -->
    <div class="page cover">
        <div class="cover-tag">BÔNUS EXCLUSIVO FIT EM CASA</div>
        <h1>Lista de Compras<br>do Casal Express</h1>
        <div class="cover-divider"></div>
        <p>A despensa inteligente com desperdício zero para preparar refeições saudáveis rapidamente e sem complicação.</p>
        <div class="cover-footer">Editora Fit em Casa &copy; 2026</div>
    </div>

    <!-- PAGE 2: CONCEITO DE DESPERDÍCIO ZERO -->
    <div class="page">
        <div class="page-header">
            <span>Capítulo 1: Desperdício Zero</span>
            <span class="brand">FIT EM CASA</span>
        </div>
        <div class="page-content">
            <h2 class="page-title">O Conceito de <span>Desperdício Zero</span></h2>
            <p class="intro-text">
                Um dos maiores vilões de cozinhar em casa é o desperdício de vegetais, hortaliças e sobras na geladeira, o que gera frustração e custos adicionais. A solução para isso é a Despensa Multifuncional Inteligente.
            </p>
            
            <div class="grid-2">
                <div class="card">
                    <h3>Ingredientes Versáteis</h3>
                    <p>Compre itens que servem para múltiplas receitas. Por exemplo, a abobrinha pode ser grelhada, ralada na omelete ou fatiada no stir-fry.</p>
                </div>
                <div class="card">
                    <h3>Poder do Congelador</h3>
                    <p>Compre vegetais pré-lavados e congelados (como espinafre, brócolis, cenoura picada). Eles não estragam em 3 dias e mantêm 100% dos nutrientes.</p>
                </div>
            </div>
            
            <p class="intro-text">
                Planejar a lista de compras é o passo número um para economizar tempo no supermercado. Ao entrar no estabelecimento sabendo exatamente o que comprar, você evita compras impulsivas e sai do caixa em menos de 15 minutos.
            </p>
        </div>
        <div class="page-footer">
            <span>Lista de Compras do Casal Express</span>
            <span>Página 2</span>
        </div>
    </div>

    <!-- PAGE 3: CHECKLIST DE COMPRAS PARTE 1 -->
    <div class="page">
        <div class="page-header">
            <span>Capítulo 2: Checklist Semanal</span>
            <span class="brand">FIT EM CASA</span>
        </div>
        <div class="page-content">
            <h2 class="page-title">A Checklist <span>Semanal Express</span></h2>
            <p class="intro-text">
                Use esta lista estruturada para guiar suas compras de reposição rápida todas as semanas.
            </p>
            
            <div class="checklist-box">
                <div class="checklist-grid">
                    <div class="checklist-category">
                        <h4>Proteínas Grelhar/Assar</h4>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Peito de frango (filetado ou em cubos)</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Patinho moído de primeira</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Filés de tilápia frescos</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Ovos extras (mínimo 30 unidades)</span></div>
                    </div>
                    <div class="checklist-category">
                        <h4>Proteínas Estocagem/Lata</h4>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Atum sólido ao natural em lata</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Sardinha em molho de tomate</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Grão de bico cozido em conserva</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Tofu firme (opção vegetariana)</span></div>
                    </div>
                </div>
            </div>

            <div class="checklist-box">
                <div class="checklist-grid">
                    <div class="checklist-category">
                        <h4>Carboidratos Saudáveis</h4>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Goma de tapioca hidratada</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Rap10 integral ou tortilhas de trigo</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Batata doce ou mandioca pré-cozida</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Arroz integral ou quinoa</span></div>
                    </div>
                    <div class="checklist-category">
                        <h4>Gorduras do Bem</h4>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Azeite de oliva extra virgem</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Creme de ricota light ou cottage</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Castanhas de caju ou do Pará</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Abacate médio maduro</span></div>
                    </div>
                </div>
            </div>
        </div>
        <div class="page-footer">
            <span>Lista de Compras do Casal Express</span>
            <span>Página 3</span>
        </div>
    </div>

    <!-- PAGE 4: CHECKLIST DE COMPRAS PARTE 2 -->
    <div class="page">
        <div class="page-header">
            <span>Capítulo 2: Checklist Semanal (Cont.)</span>
            <span class="brand">FIT EM CASA</span>
        </div>
        <div class="page-content">
            <h2 class="page-title">Hortifrúti e <span>Temperos Aceleradores</span></h2>
            <p class="intro-text">
                Complete sua lista de compras com itens frescos e temperos que dão sabor instantâneo às receitas práticas em 10 minutos.
            </p>
            
            <div class="checklist-box">
                <div class="checklist-grid">
                    <div class="checklist-category">
                        <h4>Hortifrúti Durável</h4>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Tomates cereja ou italiano firme</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Cebola roxa e alho descascado</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Limão taiti (para temperos rápidos)</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Cenoura ralada pré-embalada</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Abobrinha italiana ou berinjela</span></div>
                    </div>
                    <div class="checklist-category">
                        <h4>Congelados Práticos</h4>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Flores de Brócolis congeladas</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Ervilhas frescas congeladas</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Espinafre picado congelado em blocos</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Mix de vegetais express (congelado)</span></div>
                    </div>
                </div>
            </div>

            <div class="checklist-box">
                <div class="checklist-grid">
                    <div class="checklist-category">
                        <h4>Especiarias & Ervas (Bancada)</h4>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Sal rosa ou sal marinho grosso moído</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Páprica defumada e cúrcuma em pó</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Pimenta calabresa seca e orégano</span></div>
                        <div class="checklist-item"><div class="checkbox-mock"></div><span>Molho de soja (shoyu) com redução de sódio</span></div>
                    </div>
                </div>
            </div>
        </div>
        <div class="page-footer">
            <span>Lista de Compras do Casal Express</span>
            <span>Página 4</span>
        </div>
    </div>

    <!-- PAGE 5: SEGREDOS DE COMPRA -->
    <div class="page">
        <div class="page-header">
            <span>Capítulo 3: Dicas de Compra Rápida</span>
            <span class="brand">FIT EM CASA</span>
        </div>
        <div class="page-content">
            <h2 class="page-title">Hacks para Comprar em <span>15 Minutos</span></h2>
            <p class="intro-text">
                Ir ao mercado não precisa ser um passeio longo e ineficiente. Use estas regras de ouro desenvolvidas para casais inteligentes economizarem tempo e energia.
            </p>
            
            <div class="step-list">
                <div class="step-item">
                    <div class="step-num">★</div>
                    <div class="step-desc">
                        <h4>A Regra da Periferia do Supermercado</h4>
                        <p>Os alimentos saudáveis e frescos (proteínas, hortifrúti, laticínios) ficam sempre nas paredes externas do mercado. Os corredores centrais guardam os ultraprocessados e enlatados desnecessários.</p>
                    </div>
                </div>
                <div class="step-item">
                    <div class="step-num">★</div>
                    <div class="step-desc">
                        <h4>Nunca compre com Fome</h4>
                        <p>Fazer compras de estômago vazio faz com que o cérebro busque carboidratos simples e salgadinhos por impulso, sabotando a despensa e o orçamento.</p>
                    </div>
                </div>
                <div class="step-item">
                    <div class="step-num">★</div>
                    <div class="step-desc">
                        <h4>A Regra dos Três Ingredientes</h4>
                        <p>Ao comprar qualquer enlatado ou tempero pronto, leia a lista de ingredientes no rótulo. Se os primeiros 3 itens contiverem açúcar, gordura hidrogenada ou nomes químicos complexos, devolva à prateleira.</p>
                    </div>
                </div>
            </div>
        </div>
        <div class="page-footer">
            <span>Lista de Compras do Casal Express</span>
            <span>Página 5</span>
        </div>
    </div>

</body>
</html>
`;

async function main() {
    console.log('Iniciando geração de PDFs com Puppeteer...');
    
    // Create folders if they do not exist
    if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
    }
    
    const browser = await puppeteer.launch({
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    try {
        // Ebook 1
        console.log('Renderizando Ebook 1: Guia Fim do iFood...');
        const page1 = await browser.newPage();
        await page1.setContent(htmlEbook1, { waitUntil: 'networkidle0' });
        const pathEbook1 = path.join(targetDir, 'guia_fim_do_ifood.pdf');
        await page1.pdf({
            path: pathEbook1,
            format: 'A4',
            printBackground: true,
            margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' }
        });
        console.log(`Ebook 1 gerado: ${pathEbook1}`);
        
        // Ebook 2
        console.log('Renderizando Ebook 2: Lista de Compras Casal Express...');
        const page2 = await browser.newPage();
        await page2.setContent(htmlEbook2, { waitUntil: 'networkidle0' });
        const pathEbook2 = path.join(targetDir, 'lista_compras_casal_express.pdf');
        await page2.pdf({
            path: pathEbook2,
            format: 'A4',
            printBackground: true,
            margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' }
        });
        console.log(`Ebook 2 gerado: ${pathEbook2}`);
        
    } catch (err) {
        console.error('Erro durante geração dos PDFs:', err);
    } finally {
        await browser.close();
        console.log('Finalizado.');
    }
}

main();
