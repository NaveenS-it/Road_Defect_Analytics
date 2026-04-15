document.addEventListener('DOMContentLoaded', () => {

    const historyGrid = document.getElementById('historyGrid');
    const emptyState = document.getElementById('emptyState');
    const clearHistoryBtn = document.getElementById('clearHistoryBtn');

    function renderHistory() {
        const historyStr = localStorage.getItem('detectionHistory');
        const historyArr = historyStr ? JSON.parse(historyStr) : [];

        historyGrid.innerHTML = '';

        if (historyArr.length === 0) {
            emptyState.classList.remove('d-none');
            clearHistoryBtn.classList.add('d-none');
            return;
        }

        emptyState.classList.add('d-none');
        clearHistoryBtn.classList.remove('d-none');

        historyArr.forEach((item, index) => {
            const dateObj = new Date(item.timestamp);
            const dateDisplay = dateObj.toLocaleDateString() + ' // ' + dateObj.toLocaleTimeString();

            let imageUrl = item.output_image;
            if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('data:')) {
                imageUrl = 'http://127.0.0.1:5000/' + imageUrl;
            }
            if (!imageUrl) imageUrl = 'https://via.placeholder.com/300x200.png?text=DATA+LOST';

            const an = item.analytics || {};
            const def = an.defects || {};
            const sScore = an.safety_score !== undefined ? an.safety_score : 100;
            const anomalyCount = (def.pathole || 0) + (def.crack || 0) + (def.wear || 0);

            const cardHtml = `
                <div class="col-xl-3 col-lg-4 col-md-6">
                    <div class="info-card p-0 overflow-hidden h-100 d-flex flex-column border-glass" style="transition: transform 0.3s ease;">
                        <div class="position-relative" style="height: 180px; background:#000;">
                            <img src="${imageUrl}" style="width:100%; height:100%; object-fit:cover; opacity: 0.8;" alt="Scan Result">
                            <div class="position-absolute top-0 start-0 w-100 h-100" style="background: linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.8))"></div>
                            <div class="position-absolute bottom-0 start-0 p-3">
                                <span class="badge-aura badge-warning small" style="font-family:'JetBrains Mono'">RECON_${item.image_id ? item.image_id.substring(0, 4).toUpperCase() : 'NULL'}</span>
                            </div>
                        </div>
                        <div class="p-3 d-flex flex-column flex-grow-1">
                            <div class="text-dim smaller mb-3"><i class="fa-solid fa-clock-rotate-left me-1"></i> ${dateDisplay}</div>
                            
                            <div class="d-flex justify-content-between mb-2">
                                <span class="text-muted smaller">Aura Rating</span>
                                <span class="text-emerald small fw-bold">${sScore}</span>
                            </div>
                            <div class="d-flex justify-content-between mb-3">
                                <span class="text-muted smaller">Detected Anomalies</span>
                                <span class="text-main small fw-bold">${anomalyCount}</span>
                            </div>
                            
                            <button class="btn-primary-aura w-100 mt-auto view-report-btn" data-index="${index}" style="padding: 10px; font-size: 0.8rem;">
                                <i class="fa-solid fa-folder-open me-2"></i> RESTORE SESSION
                            </button>
                        </div>
                    </div>
                </div>
            `;

            historyGrid.insertAdjacentHTML('beforeend', cardHtml);
        });

        // Add hover effects for cards
        document.querySelectorAll('.info-card').forEach(card => {
            card.addEventListener('mouseenter', () => card.style.transform = 'translateY(-5px)');
            card.addEventListener('mouseleave', () => card.style.transform = 'translateY(0)');
        });

        document.querySelectorAll('.view-report-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const btnRef = e.target.closest('.view-report-btn');
                const idx = btnRef.getAttribute('data-index');
                localStorage.setItem('currentDetection', JSON.stringify(historyArr[idx]));
                window.location.href = 'dashboard.html';
            });
        });
    }

    renderHistory();

    clearHistoryBtn.addEventListener('click', () => {
        if (confirm("CRITICAL ACTION: This will purge all local reconnaissance records. Proceed?")) {
            localStorage.removeItem('detectionHistory');
            renderHistory();
        }
    });
});
