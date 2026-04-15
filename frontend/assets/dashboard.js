document.addEventListener('DOMContentLoaded', () => {
    const reportDataStr = localStorage.getItem('currentDetection');
    if (!reportDataStr) { window.location.href = 'index.html'; return; }

    const data = JSON.parse(reportDataStr);
    const analytics = data.analytics || {};

    // Safety Fallbacks
    const defects = analytics.defects || { pathole: 0, crack: 0, wear: 0 };
    const spatial = analytics.spatial || { left: 0, right: 0, top: 0, bottom: 0, center: 0 };
    const pCount = defects.pathole || 0, cCount = defects.crack || 0, wCount = defects.wear || 0;
    const totalCount = pCount + cCount + wCount;

    // TOP METRICS
    document.getElementById('totalDefects').textContent = totalCount;
    document.getElementById('safetyScore').textContent = analytics.safety_score !== undefined ? analytics.safety_score : 100;
    document.getElementById('areaPct').textContent = analytics.total_area_affected !== undefined ? analytics.total_area_affected + "%" : "0%";
    document.getElementById('estCost').textContent = analytics.estimated_cost !== undefined ? "$" + analytics.estimated_cost : "$0";

    // IMAGE APP
    let imageUrl = data.output_image;
    if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('data:')) {
        imageUrl = 'http://127.0.0.1:5000/' + imageUrl;
    }
    document.getElementById('processedImage').src = imageUrl || 'https://via.placeholder.com/800x500.png?text=DATA+UNAVAILABLE';

    // CHART GLOBALS
    Chart.defaults.color = '#94a3b8';
    Chart.defaults.font.family = 'Plus Jakarta Sans';

    // DOUGHNUT CHART
    const ctxType = document.getElementById('typeDoughnutChart').getContext('2d');
    new Chart(ctxType, {
        type: 'doughnut',
        data: {
            labels: ['Potholes', 'Cracks', 'Wear'],
            datasets: [{
                data: [pCount, cCount, wCount],
                backgroundColor: ['#3b82f6', '#06b6d4', '#6366f1'],
                borderColor: '#020617',
                borderWidth: 4,
                hoverOffset: 12
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false, cutout: '78%',
            plugins: {
                legend: { position: 'bottom', labels: { boxWidth: 8, padding: 20, font: { size: 10, weight: '600' } } }
            }
        }
    });

    // RADAR CHART
    const ctxRadar = document.getElementById('spatialRadarChart').getContext('2d');
    new Chart(ctxRadar, {
        type: 'radar',
        data: {
            labels: ['T', 'R', 'B', 'L', 'C'],
            datasets: [{
                label: 'Spatial Density',
                data: [spatial.top, spatial.right, spatial.bottom, spatial.left, spatial.center],
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderColor: '#3b82f6',
                pointBackgroundColor: '#020617',
                pointBorderColor: '#06b6d4',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            scales: {
                r: {
                    angleLines: { color: 'rgba(59, 130, 246, 0.1)' },
                    grid: { color: 'rgba(59, 130, 246, 0.1)' },
                    pointLabels: { color: '#64748b', font: { size: 10, weight: '700' } },
                    ticks: { display: false },
                    suggestedMax: 10
                }
            },
            plugins: { legend: { display: false } }
        }
    });

    // DATA TABLE
    const tbody = document.getElementById('defectTableBody');
    const defectList = analytics.defect_list || [];

    if (defectList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center text-dim py-5">No telemetry records available for this sector.</td></tr>`;
    } else {
        defectList.forEach(defect => {
            let uClass = 'badge-stable';
            switch (defect.urgency.toLowerCase()) {
                case 'critical': uClass = 'badge-critical'; break;
                case 'high': uClass = 'badge-warning'; break;
                case 'medium': uClass = 'badge-warning'; break;
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="text-dim small" style="font-family:'JetBrains Mono'">${defect.id}</td>
                <td class="fw-bold">${defect.type}</td>
                <td>
                    <div class="d-flex align-items-center gap-2">
                        <span class="small fw-bold" style="color:var(--accent-blue)">${defect.confidence}%</span>
                        <div style="flex:1; height:6px; background:rgba(255,255,255,0.03); border-radius:10px; overflow:hidden">
                            <div style="width:${defect.confidence}%; height:100%; background:linear-gradient(to right, var(--accent-blue), var(--accent-cyan)); border-radius:10px shadow:0 0 10px var(--accent-blue-glow)"></div>
                        </div>
                    </div>
                </td>
                <td class="text-dim fw-medium">${defect.area_pct}%</td>
                <td><span class="badge-aura ${uClass}">${defect.urgency}</span></td>
            `;
            tbody.appendChild(tr);
        });
    }
});
