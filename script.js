// State management
let players = [];
let rounds = 0;
let gameMode = 'highest'; // 'highest' eller 'lowest'
let gameType = 'normal'; // 'normal', 'femkamp', 'boms', '301'

// Initialize with some demo data (optional)
function initGame() {
    // Hent data fra localStorage hvis den finnes
    const savedData = localStorage.getItem('kortspillData');
    if (savedData) {
        try {
            const data = JSON.parse(savedData);
            players = data.players;
            rounds = data.rounds;
            gameMode = data.gameMode || 'highest';
            gameType = data.gameType || 'normal';
            document.getElementById('gameMode').value = gameMode;
            document.getElementById('gameType').value = gameType;
            applyGameTypeRules();
            renderTable();
            updateLeaderboard();
        } catch (e) {
            console.error('Feil ved lasting av data:', e);
        }
    }
}

// Legg til deltaker
function addPlayer() {
    const input = document.getElementById('playerInput');
    const name = input.value.trim();

    if (name === '') {
        alert('Vennligst skriv inn et navn!');
        return;
    }

    if (players.some(p => p.name.toLowerCase() === name.toLowerCase())) {
        alert('Denne deltakeren er allerede lagt til!');
        return;
    }

    if (gameType === 'femkamp' && rounds < 5) {
        rounds = 5;
        players.forEach(player => {
            player.scores = player.scores.concat(Array(rounds - player.scores.length).fill(0));
        });
    }

    players.push({
        name: name,
        scores: Array(rounds).fill(0)
    });

    input.value = '';
    input.focus();
    renderTable();
    updateLeaderboard();
    saveData();
}

// Legg til runde
function addRound() {
    if (players.length === 0) {
        alert('Legg til minst en deltaker før du legger til runder!');
        return;
    }

    if (gameType === 'femkamp' && rounds >= 5) {
        alert('Femkamp har allerede 5 runder.');
        return;
    }

    rounds++;
    players.forEach(player => {
        player.scores.push(0);
    });

    renderTable();
    updateLeaderboard();
    saveData();

    // Fokuser på første input i nye runden
    const firstInputId = `score-0-${rounds - 1}`;
    const firstInput = document.getElementById(firstInputId);
    if (firstInput) {
        firstInput.focus();
        firstInput.select();
    }
}

// Oppdater poengsum når bruker endrer verdi
function updateScore(playerIndex, roundIndex) {
    const input = document.getElementById(`score-${playerIndex}-${roundIndex}`);
    const value = parseInt(input.value) || 0;
    players[playerIndex].scores[roundIndex] = value;
    
    renderTotals();
    updateLeaderboard();
    saveData();
}

// Håndter tastetrykk i poengfelt
function handleScoreKeydown(event, playerIndex, roundIndex) {
    if (event.key === 'Enter') {
        event.preventDefault();
        
        // Hvis dette er siste spiller i runden, legg til ny runde
        if (playerIndex === players.length - 1) {
            addRound();
        } else {
            // Hopp til neste spiller i samme runde
            const nextInputId = `score-${playerIndex + 1}-${roundIndex}`;
            const nextInput = document.getElementById(nextInputId);
            if (nextInput) {
                nextInput.focus();
                nextInput.select();
            }
        }
    }
}

// Slett deltaker
function deletePlayer(index) {
    if (confirm(`Er du sikker på at du vil slette ${players[index].name}?`)) {
        players.splice(index, 1);
        renderTable();
        updateLeaderboard();
        saveData();
    }
}

// Beregn total for en deltaker
function getTotal(playerIndex) {
    const sum = players[playerIndex].scores.reduce((sum, score) => sum + score, 0);
    if (gameType === '301') {
        return 301 - sum;
    }
    return sum;
}

// Render tabell
function renderTable() {
    const table = document.getElementById('scoreTable');
    const headerRow = document.getElementById('headerRow');
    const scoreBody = document.getElementById('scoreBody');
    const totalRow = document.getElementById('totalRow');

    // Rens header (behold "Runde")
    while (headerRow.children.length > 1) {
        headerRow.removeChild(headerRow.lastChild);
    }

    // Legg til deltakere som kolonner i header
    players.forEach((player, index) => {
        const th = document.createElement('th');
        th.innerHTML = `
            <div style="display: flex; flex-direction: column; align-items: center; gap: 0.3rem;">
                <span>${player.name}</span>
                <button class="btn-delete" onclick="deletePlayer(${index})" title="Slett deltaker">×</button>
            </div>
        `;
        headerRow.appendChild(th);
    });

    // Rens body
    scoreBody.innerHTML = '';

    const femkampLabels = ['Minst stikk', 'Kløver', 'Damer', 'Kabal', 'Mest stikk'];

    // Legg til runder som rader
    for (let roundIndex = 0; roundIndex < rounds; roundIndex++) {
        const tr = document.createElement('tr');
        
        // Rundé-navn
        const roundTd = document.createElement('td');
        roundTd.className = 'round-col';
        if (gameType === 'femkamp') {
            roundTd.textContent = femkampLabels[roundIndex] || `Runde ${roundIndex + 1}`;
        } else if (gameType === '301') {
            roundTd.textContent = `Runde ${roundIndex + 1}`;
        } else {
            roundTd.textContent = `Runde ${roundIndex + 1}`;
        }
        tr.appendChild(roundTd);

        // Poeng for denne runden for hver deltaker
        players.forEach((player, playerIndex) => {
            const td = document.createElement('td');
            const score = player.scores[roundIndex] || 0;
            td.innerHTML = `
                <input 
                    type="number" 
                    class="score-input" 
                    id="score-${playerIndex}-${roundIndex}"
                    value="${score}"
                    onchange="updateScore(${playerIndex}, ${roundIndex})"
                    oninput="updateScore(${playerIndex}, ${roundIndex})"
                    onfocus="this.select()"
                    onkeydown="handleScoreKeydown(event, ${playerIndex}, ${roundIndex})"
                >
            `;
            tr.appendChild(td);
        });

        scoreBody.appendChild(tr);
    }

    renderTotals();
}

// Render totaler
function renderTotals() {
    const totalRow = document.getElementById('totalRow');
    
    // Rens (behold "TOTAL")
    while (totalRow.children.length > 1) {
        totalRow.removeChild(totalRow.lastChild);
    }

    // Legg til total for hver deltaker
    players.forEach((player, playerIndex) => {
        const td = document.createElement('td');
        const total = getTotal(playerIndex);
        td.className = 'score-value';
        td.textContent = total;
        totalRow.appendChild(td);
    });
}

// Oppdater lederstatus
function updateLeaderboard() {
    const leaderboard = document.getElementById('leaderboard');
    leaderboard.innerHTML = '';

    if (players.length === 0) {
        leaderboard.innerHTML = '<div class="empty-leaderboard">Ingen deltakere lagt til ennå</div>';
        return;
    }

    // Sorter etter poeng (avhengig av spillmodus)
    const sorted = [...players].map((player, index) => ({
        ...player,
        total: getTotal(index)
    })).sort((a, b) => {
        if (gameMode === 'lowest') {
            return a.total - b.total; // Lavest først
        } else {
            return b.total - a.total; // Høyest først
        }
    });

    // Vis top 3
    sorted.slice(0, 3).forEach((player, position) => {
        const medals = ['🥇', '🥈', '🥉'];
        const item = document.createElement('div');
        item.className = 'leaderboard-item';
        item.innerHTML = `
            <div class="leaderboard-position">${medals[position]}</div>
            <div class="leaderboard-name">${player.name}</div>
            <div class="leaderboard-points">${player.total} poeng</div>
        `;
        leaderboard.appendChild(item);
    });

    // Vis resten
    if (sorted.length > 3) {
        const othersDiv = document.createElement('div');
        othersDiv.style.gridColumn = 'auto';
        let othersHTML = '<strong>Øvrige:</strong><br>';
        sorted.slice(3).forEach((player, idx) => {
            othersHTML += `${idx + 4}. ${player.name}: ${player.total} poeng<br>`;
        });
        othersDiv.innerHTML = othersHTML;
        othersDiv.style.padding = '1rem';
        othersDiv.style.backgroundColor = 'rgba(212, 175, 55, 0.2)';
        othersDiv.style.borderRadius = '8px';
        othersDiv.style.gridColumn = '1 / -1';
        leaderboard.appendChild(othersDiv);
    }
}

// Nullstill hele spillet
function resetGame() {
    if (confirm('Er du sikker på at du vil nullstille hele spillet?')) {
        players = [];
        rounds = 0;
        gameMode = 'highest';
        gameType = 'normal';
        document.getElementById('gameMode').value = gameMode;
        document.getElementById('gameType').value = gameType;
        applyGameTypeRules();
        document.getElementById('playerInput').value = '';
        renderTable();
        updateLeaderboard();
        saveData();
    }
}

// Endre spillmodus
function changeGameMode() {
    gameMode = document.getElementById('gameMode').value;
    updateLeaderboard();
    saveData();
}

function applyGameTypeRules() {
    const addRoundBtn = document.getElementById('addRoundBtn');
    if (gameType === '301') {
        gameMode = 'lowest';
        document.getElementById('gameMode').value = gameMode;
        document.getElementById('gameMode').disabled = true;
        if (addRoundBtn) addRoundBtn.disabled = false;
    } else {
        document.getElementById('gameMode').disabled = false;
        if (gameType === 'normal' || gameType === 'boms' || gameType === 'casino') {
            gameMode = 'highest';
            document.getElementById('gameMode').value = gameMode;
        }
        if (addRoundBtn) addRoundBtn.disabled = (gameType === 'femkamp');
    }

    if (gameType === 'femkamp') {
        if (rounds !== 5) {
            rounds = 5;
            players.forEach(player => {
                if (player.scores.length < rounds) {
                    player.scores = player.scores.concat(Array(rounds - player.scores.length).fill(0));
                } else if (player.scores.length > rounds) {
                    player.scores = player.scores.slice(0, rounds);
                }
            });
        }
    }
}

// Endre spilltype
function changeGameType() {
    gameType = document.getElementById('gameType').value;
    applyGameTypeRules();
    renderTable();
    updateLeaderboard();
    saveData();
}

// Lagre data til localStorage
function saveData() {
    const data = {
        players: players,
        rounds: rounds,
        gameMode: gameMode,
        gameType: gameType
    };
    localStorage.setItem('kortspillData', JSON.stringify(data));
}

// Tillat Enter-tast for å legge til deltaker
document.addEventListener('DOMContentLoaded', function() {
    const playerInput = document.getElementById('playerInput');
    playerInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            addPlayer();
        }
    });
    
    initGame();
});
