/**
 * 财智规划 - 智能财务规划工具
 * 核心计算逻辑和交互功能
 */

// ============================================
// 配置常量
// ============================================

const CONFIG = {
    // 城市生活成本基准（月）
    cityBaseCost: {
        tier1: 6000,  // 一线城市
        tier2: 4500,  // 二线城市
        tier3: 3500,  // 三线城市
        tier4: 2500   // 四线及以下
    },
    
    // 家庭规模系数
    familySizeMultiplier: {
        1: 1.0,
        2: 1.6,
        3: 1.9,
        4: 2.2
    },
    
    // 收入调整系数范围
    incomeAdjustment: {
        min: 0.6,
        max: 1.5
    },
    
    // 风险等级阈值
    riskThresholds: {
        coverageMonths: {
            high: 3,
            medium: 6
        },
        dti: {
            low: 20,
            medium: 40,
            high: 60
        },
        surplusRate: {
            danger: 0,
            low: 10,
            medium: 20,
            good: 30
        }
    },
    
    // 分配比例（基于风险等级）
    allocationRatios: {
        high: {
            emergency: 0.45,
            investment: 0.05,
            flexible: 0.12
        },
        mediumHigh: {
            emergency: 0.35,
            investment: 0.15,
            flexible: 0.15
        },
        medium: {
            emergency: 0.25,
            investment: 0.25,
            flexible: 0.18
        },
        low: {
            emergency: 0.12,
            investment: 0.30,
            flexible: 0.25
        }
    },
    
    // 投资建议配置
    investmentProfiles: {
        conservative: {
            name: '保守型',
            cash: { min: 60, max: 80 },
            bonds: { min: 20, max: 40 },
            stocks: { min: 0, max: 10 },
            alternatives: { min: 0, max: 0 }
        },
        moderate: {
            name: '稳健型',
            cash: { min: 20, max: 30 },
            bonds: { min: 40, max: 50 },
            stocks: { min: 20, max: 30 },
            alternatives: { min: 0, max: 5 }
        },
        growth: {
            name: '成长型',
            cash: { min: 10, max: 20 },
            bonds: { min: 20, max: 30 },
            stocks: { min: 40, max: 60 },
            alternatives: { min: 5, max: 10 }
        }
    },
    
    // 图表颜色
    chartColors: {
        debt: '#ef4444',
        expense: '#f97316', 
        emergency: '#22c55e',
        investment: '#3b82f6',
        flexible: '#a855f7',
        
        // 投资类别颜色
        cash: '#22c55e',
        bonds: '#3b82f6',
        stocks: '#f97316',
        alternatives: '#a855f7'
    }
};

// ============================================
// 工具函数
// ============================================

/**
 * 格式化货币
 */
function formatCurrency(amount) {
    return new Intl.NumberFormat('zh-CN', {
        style: 'currency',
        currency: 'CNY',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

/**
 * 格式化百分比
 */
function formatPercent(value) {
    return `${Math.round(value)}%`;
}

/**
 * 动画数字
 */
function animateNumber(element, target, duration = 1000, isPercent = false) {
    const start = 0;
    const startTime = performance.now();
    
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // 使用easeOutExpo缓动函数
        const easeProgress = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(start + (target - start) * easeProgress);
        
        element.textContent = isPercent ? formatPercent(current) : current;
        
        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }
    
    requestAnimationFrame(update);
}

/**
 * 显示Toast通知
 */
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${type === 'success' ? '✅' : '❌'}</span>
        <span class="toast-message">${message}</span>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease-out forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============================================
// 核心计算函数
// ============================================

/**
 * 估算月度生活开支
 */
function estimateMonthlyExpense(income, city, familySize) {
    const baseCost = CONFIG.cityBaseCost[city] || CONFIG.cityBaseCost.tier2;
    const familyMultiplier = CONFIG.familySizeMultiplier[familySize] || 1.0;
    
    // 基于收入的调整系数（收入越高，生活成本相对比例可能越高）
    let incomeAdjust = 1.0;
    if (income < 8000) {
        incomeAdjust = CONFIG.incomeAdjustment.min;
    } else if (income > 30000) {
        incomeAdjust = CONFIG.incomeAdjustment.max;
    } else {
        // 线性插值
        incomeAdjust = 0.6 + (income - 8000) / (30000 - 8000) * 0.9;
    }
    
    return Math.round(baseCost * familyMultiplier * incomeAdjust);
}

/**
 * 计算核心财务指标
 */
function calculateFinancialMetrics(data) {
    const { income, debt, savings, expense } = data;
    
    // 1. 储蓄覆盖月数
    const coverageMonths = expense > 0 ? savings / expense : 0;
    
    // 2. 债务收入比 (DTI)
    const dti = income > 0 ? (debt / income) * 100 : 0;
    
    // 3. 月度可支配结余
    const disposableIncome = income - debt - expense;
    
    // 4. 结余率
    const surplusRate = income > 0 ? (disposableIncome / income) * 100 : 0;
    
    return {
        coverageMonths: Math.round(coverageMonths * 10) / 10,
        dti: Math.round(dti * 10) / 10,
        disposableIncome: Math.round(disposableIncome),
        surplusRate: Math.round(surplusRate * 10) / 10
    };
}

/**
 * 评估风险等级
 */
function assessRiskLevel(metrics) {
    const { coverageMonths, dti, surplusRate } = metrics;
    const thresholds = CONFIG.riskThresholds;
    
    // 风险评估矩阵
    if (coverageMonths < thresholds.coverageMonths.high) {
        return { level: 'high', label: '高风险', class: 'high' };
    }
    
    if (coverageMonths < thresholds.coverageMonths.medium) {
        if (dti > thresholds.dti.high || surplusRate < thresholds.surplusRate.danger) {
            return { level: 'high', label: '高风险', class: 'high' };
        }
        if (dti > thresholds.dti.medium || surplusRate < thresholds.surplusRate.low) {
            return { level: 'mediumHigh', label: '中高风险', class: 'medium-high' };
        }
        if (dti > thresholds.dti.low || surplusRate < thresholds.surplusRate.medium) {
            return { level: 'medium', label: '中风险', class: 'medium' };
        }
        return { level: 'low', label: '低风险', class: 'low' };
    }
    
    // 储蓄 >= 6个月
    if (dti > thresholds.dti.high || surplusRate < thresholds.surplusRate.danger) {
        return { level: 'medium', label: '中风险', class: 'medium' };
    }
    if (dti > thresholds.dti.medium || surplusRate < thresholds.surplusRate.low) {
        return { level: 'medium', label: '中低风险', class: 'medium' };
    }
    return { level: 'low', label: '低风险', class: 'low' };
}

/**
 * 计算财务健康度评分
 */
function calculateHealthScore(metrics) {
    const { coverageMonths, dti, surplusRate } = metrics;
    
    // 储蓄安全分 (30%)
    const savingsScore = Math.min(100, (coverageMonths / 6) * 100);
    
    // 债务健康分 (30%)
    let debtScore;
    if (dti <= 20) {
        debtScore = 100;
    } else if (dti <= 40) {
        debtScore = 80;
    } else if (dti <= 60) {
        debtScore = 60;
    } else {
        debtScore = Math.max(0, 100 - (dti - 60) * 5);
    }
    
    // 收支平衡分 (20%)
    let balanceScore;
    if (surplusRate >= 30) {
        balanceScore = 100;
    } else if (surplusRate >= 20) {
        balanceScore = 80;
    } else if (surplusRate >= 10) {
        balanceScore = 60;
    } else if (surplusRate >= 0) {
        balanceScore = 40;
    } else {
        balanceScore = 0;
    }
    
    // 综合分数（暂时不计算投资合理分，给予基础分）
    const investmentScore = 70; // 基础分
    
    const totalScore = Math.round(
        savingsScore * 0.3 + 
        debtScore * 0.3 + 
        balanceScore * 0.2 + 
        investmentScore * 0.2
    );
    
    return {
        total: totalScore,
        savings: Math.round(savingsScore),
        debt: Math.round(debtScore),
        balance: Math.round(balanceScore),
        investment: Math.round(investmentScore)
    };
}

/**
 * 生成资金分配方案
 */
function generateAllocation(data, metrics, riskLevel) {
    const { income, debt, expense } = data;
    const { disposableIncome } = metrics;
    
    // 获取对应风险等级的分配比例
    const ratios = CONFIG.allocationRatios[riskLevel.level] || CONFIG.allocationRatios.medium;
    
    // 刚性支出
    const debtAmount = debt;
    const expenseAmount = expense;
    
    // 可支配收入的分配
    let emergencyAmount = 0;
    let investmentAmount = 0;
    let flexibleAmount = 0;
    
    if (disposableIncome > 0) {
        emergencyAmount = Math.round(disposableIncome * ratios.emergency);
        investmentAmount = Math.round(disposableIncome * ratios.investment);
        flexibleAmount = Math.round(disposableIncome * ratios.flexible);
        
        // 确保总额不超过可支配收入
        const allocatedTotal = emergencyAmount + investmentAmount + flexibleAmount;
        if (allocatedTotal > disposableIncome) {
            const scale = disposableIncome / allocatedTotal;
            emergencyAmount = Math.round(emergencyAmount * scale);
            investmentAmount = Math.round(investmentAmount * scale);
            flexibleAmount = disposableIncome - emergencyAmount - investmentAmount;
        }
    }
    
    // 计算百分比
    const allocations = [
        {
            name: '债务偿还',
            amount: debtAmount,
            percent: income > 0 ? (debtAmount / income * 100).toFixed(1) : 0,
            color: CONFIG.chartColors.debt,
            icon: '💳',
            description: '房贷、车贷、消费贷等'
        },
        {
            name: '必要开支',
            amount: expenseAmount,
            percent: income > 0 ? (expenseAmount / income * 100).toFixed(1) : 0,
            color: CONFIG.chartColors.expense,
            icon: '🏠',
            description: '食宿、交通、通讯等'
        },
        {
            name: '应急储备',
            amount: emergencyAmount,
            percent: income > 0 ? (emergencyAmount / income * 100).toFixed(1) : 0,
            color: CONFIG.chartColors.emergency,
            icon: '🛡️',
            description: '建立6个月应急资金'
        },
        {
            name: '投资理财',
            amount: investmentAmount,
            percent: income > 0 ? (investmentAmount / income * 100).toFixed(1) : 0,
            color: CONFIG.chartColors.investment,
            icon: '📈',
            description: '长期资产增值'
        },
        {
            name: '弹性消费',
            amount: flexibleAmount,
            percent: income > 0 ? (flexibleAmount / income * 100).toFixed(1) : 0,
            color: CONFIG.chartColors.flexible,
            icon: '🎉',
            description: '生活品质提升'
        }
    ];
    
    return allocations.filter(a => a.amount > 0);
}

/**
 * 生成投资建议
 */
function generateInvestmentAdvice(riskLevel, riskTolerance, lifeStage) {
    // 根据风险等级和个人偏好选择投资配置
    let profile;
    
    if (riskLevel.level === 'high' || lifeStage === 'preRetire') {
        profile = 'conservative';
    } else if (riskLevel.level === 'low' && riskTolerance >= 4 && lifeStage === 'single') {
        profile = 'growth';
    } else {
        profile = 'moderate';
    }
    
    const investProfile = CONFIG.investmentProfiles[profile];
    
    // 计算具体分配比例（取范围中值）
    const allocations = [
        {
            name: '现金等价物',
            percent: Math.round((investProfile.cash.min + investProfile.cash.max) / 2),
            color: CONFIG.chartColors.cash,
            description: '货币基金、定期存款'
        },
        {
            name: '债券/固收',
            percent: Math.round((investProfile.bonds.min + investProfile.bonds.max) / 2),
            color: CONFIG.chartColors.bonds,
            description: '国债、企业债、债券基金'
        },
        {
            name: '股票/权益',
            percent: Math.round((investProfile.stocks.min + investProfile.stocks.max) / 2),
            color: CONFIG.chartColors.stocks,
            description: '股票、股票型基金'
        }
    ];
    
    // 添加另类投资（如果有）
    if (investProfile.alternatives.max > 0) {
        allocations.push({
            name: '另类投资',
            percent: Math.round((investProfile.alternatives.min + investProfile.alternatives.max) / 2),
            color: CONFIG.chartColors.alternatives,
            description: 'REITs、黄金等'
        });
    }
    
    return {
        type: investProfile.name,
        allocations: allocations.filter(a => a.percent > 0)
    };
}

/**
 * 生成行动建议
 */
function generateActionItems(metrics, riskLevel, data) {
    const { coverageMonths, dti, surplusRate, disposableIncome } = metrics;
    const actions = [];
    
    // 高优先级：应急储备不足
    if (coverageMonths < 3) {
        const monthlyTarget = Math.round(data.expense * 0.5);
        actions.push({
            priority: 1,
            title: '紧急建立应急储备',
            description: `您的应急储备仅覆盖${coverageMonths.toFixed(1)}个月，建议每月存入${formatCurrency(monthlyTarget)}，尽快达到3个月覆盖`
        });
    } else if (coverageMonths < 6) {
        const monthlyTarget = Math.round(data.expense * 0.3);
        actions.push({
            priority: 2,
            title: '继续补充应急储备',
            description: `当前储备覆盖${coverageMonths.toFixed(1)}个月，建议每月存入${formatCurrency(monthlyTarget)}，目标达到6个月覆盖`
        });
    }
    
    // 高优先级：债务比过高
    if (dti > 60) {
        actions.push({
            priority: 1,
            title: '债务率过高需警惕',
            description: `您的债务收入比达${dti.toFixed(1)}%，建议优先偿还高利率债务，考虑债务重组或延长还款期限`
        });
    } else if (dti > 40) {
        actions.push({
            priority: 2,
            title: '优化债务结构',
            description: `债务收入比${dti.toFixed(1)}%偏高，建议制定还款计划，优先处理高利率贷款`
        });
    }
    
    // 中优先级：结余率过低
    if (surplusRate < 10) {
        actions.push({
            priority: 2,
            title: '提升储蓄率',
            description: `月度结余率仅${surplusRate.toFixed(1)}%，建议审视非必要开支，目标提升至20%以上`
        });
    }
    
    // 低优先级：正向建议
    if (riskLevel.level === 'low') {
        actions.push({
            priority: 3,
            title: '财务状况良好',
            description: '您的财务健康状况优秀！建议开始制定长期投资计划，考虑退休规划和资产配置优化'
        });
    }
    
    if (disposableIncome > 0 && coverageMonths >= 6) {
        actions.push({
            priority: 3,
            title: '开始投资理财',
            description: '应急储备充足后，建议将部分资金投入低风险理财产品，让钱生钱'
        });
    }
    
    // 按优先级排序并返回前3条
    return actions.sort((a, b) => a.priority - b.priority).slice(0, 3);
}

// ============================================
// UI渲染函数
// ============================================

/**
 * 渲染健康度评分
 */
function renderHealthScore(score) {
    const scoreNumber = document.getElementById('healthScore');
    const scoreRing = document.getElementById('scoreRing');
    const healthStatus = document.getElementById('healthStatus');
    
    // 动画显示分数
    animateNumber(scoreNumber, score.total);
    
    // 更新环形进度
    const circumference = 2 * Math.PI * 54; // r=54
    const offset = circumference - (score.total / 100) * circumference;
    
    setTimeout(() => {
        scoreRing.style.strokeDashoffset = offset;
        
        // 根据分数设置颜色
        if (score.total >= 80) {
            scoreRing.style.stroke = 'var(--success)';
        } else if (score.total >= 60) {
            scoreRing.style.stroke = 'var(--primary)';
        } else if (score.total >= 40) {
            scoreRing.style.stroke = 'var(--warning)';
        } else {
            scoreRing.style.stroke = 'var(--danger)';
        }
    }, 100);
    
    // 更新状态文字
    let status;
    if (score.total >= 80) {
        status = '优秀 - 财务状况非常健康';
    } else if (score.total >= 60) {
        status = '良好 - 财务状况较为稳定';
    } else if (score.total >= 40) {
        status = '一般 - 存在改善空间';
    } else {
        status = '需关注 - 建议优先改善';
    }
    healthStatus.textContent = status;
    
    // 更新分项进度条
    setTimeout(() => {
        document.getElementById('savingsBar').style.width = `${score.savings}%`;
        document.getElementById('savingsScore').textContent = score.savings;
        
        document.getElementById('debtBar').style.width = `${score.debt}%`;
        document.getElementById('debtScore').textContent = score.debt;
        
        document.getElementById('balanceBar').style.width = `${score.balance}%`;
        document.getElementById('balanceScore').textContent = score.balance;
    }, 200);
}

/**
 * 渲染风险评估
 */
function renderRiskAssessment(metrics, riskLevel) {
    const riskLevelEl = document.getElementById('riskLevel');
    riskLevelEl.innerHTML = `<div class="risk-badge ${riskLevel.class}">${riskLevel.label}</div>`;
    
    // 更新指标
    const coverageMonths = document.getElementById('coverageMonths');
    const dtiValue = document.getElementById('dtiValue');
    const surplusRate = document.getElementById('surplusRate');
    
    coverageMonths.textContent = `${metrics.coverageMonths}个月`;
    dtiValue.textContent = `${metrics.dti}%`;
    surplusRate.textContent = `${metrics.surplusRate}%`;
    
    // 更新进度条
    setTimeout(() => {
        // 储蓄覆盖（目标6个月）
        const coveragePercent = Math.min(100, (metrics.coverageMonths / 6) * 100);
        const coverageBar = document.getElementById('coverageBar');
        coverageBar.style.width = `${coveragePercent}%`;
        coverageBar.style.backgroundColor = metrics.coverageMonths >= 6 ? 'var(--success)' : 
                                            metrics.coverageMonths >= 3 ? 'var(--warning)' : 'var(--danger)';
        
        // DTI（目标40%以下）
        const dtiPercent = Math.min(100, (metrics.dti / 80) * 100);
        const dtiBar = document.getElementById('dtiBar');
        dtiBar.style.width = `${dtiPercent}%`;
        dtiBar.style.backgroundColor = metrics.dti <= 40 ? 'var(--success)' : 
                                       metrics.dti <= 60 ? 'var(--warning)' : 'var(--danger)';
        
        // 结余率（目标20%以上）
        const surplusPercent = Math.min(100, Math.max(0, (metrics.surplusRate / 40) * 100));
        const surplusBar = document.getElementById('surplusBar');
        surplusBar.style.width = `${surplusPercent}%`;
        surplusBar.style.backgroundColor = metrics.surplusRate >= 20 ? 'var(--success)' : 
                                           metrics.surplusRate >= 10 ? 'var(--warning)' : 'var(--danger)';
    }, 300);
}

/**
 * 渲染资金分配图表
 */
function renderAllocationChart(allocations, income) {
    const donutSegments = document.getElementById('donutSegments');
    const allocationLegend = document.getElementById('allocationLegend');
    const allocationDetails = document.getElementById('allocationDetails');
    const totalIncome = document.getElementById('totalIncome');
    
    // 更新总收入
    totalIncome.textContent = formatCurrency(income);
    
    // 清空现有内容
    donutSegments.innerHTML = '';
    allocationLegend.innerHTML = '';
    allocationDetails.innerHTML = '';
    
    // 计算环形图
    const radius = 80;
    const circumference = 2 * Math.PI * radius;
    let currentOffset = 0;
    
    allocations.forEach((item, index) => {
        const percent = parseFloat(item.percent);
        const segmentLength = (percent / 100) * circumference;
        
        // 创建环形段
        const segment = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        segment.setAttribute('class', 'donut-segment');
        segment.setAttribute('cx', '100');
        segment.setAttribute('cy', '100');
        segment.setAttribute('r', radius.toString());
        segment.setAttribute('stroke', item.color);
        segment.setAttribute('stroke-dasharray', `${segmentLength} ${circumference}`);
        segment.setAttribute('stroke-dashoffset', (-currentOffset).toString());
        segment.style.opacity = '0';
        
        donutSegments.appendChild(segment);
        
        // 动画显示
        setTimeout(() => {
            segment.style.opacity = '1';
            segment.style.transition = 'opacity 0.5s ease';
        }, 100 + index * 100);
        
        currentOffset += segmentLength;
        
        // 创建图例项
        const legendItem = document.createElement('div');
        legendItem.className = 'legend-item';
        legendItem.innerHTML = `
            <span class="legend-color" style="background: ${item.color}"></span>
            <span class="legend-name">${item.name}</span>
            <span class="legend-value">${formatCurrency(item.amount)}</span>
            <span class="legend-percent">${item.percent}%</span>
        `;
        allocationLegend.appendChild(legendItem);
        
        // 创建详情卡片
        const detailItem = document.createElement('div');
        detailItem.className = 'allocation-item';
        detailItem.style.borderLeftColor = item.color;
        detailItem.innerHTML = `
            <div class="allocation-item-header">
                <span class="allocation-item-icon">${item.icon}</span>
                <span class="allocation-item-name">${item.name}</span>
            </div>
            <div class="allocation-item-amount">${formatCurrency(item.amount)}</div>
            <div class="allocation-item-percent">占收入 ${item.percent}%</div>
        `;
        allocationDetails.appendChild(detailItem);
    });
}

/**
 * 渲染投资建议
 */
function renderInvestmentAdvice(advice) {
    const investmentType = document.getElementById('investmentType');
    const investmentAllocation = document.getElementById('investmentAllocation');
    
    investmentType.innerHTML = `<span class="type-badge">${advice.type}</span>`;
    investmentAllocation.innerHTML = '';
    
    advice.allocations.forEach((item, index) => {
        const investItem = document.createElement('div');
        investItem.className = 'invest-item';
        investItem.innerHTML = `
            <span class="invest-name">${item.name}</span>
            <div class="invest-bar-container">
                <div class="invest-bar">
                    <div class="invest-fill" style="background: ${item.color}; width: 0%"></div>
                </div>
                <span class="invest-percent">${item.percent}%</span>
            </div>
        `;
        investmentAllocation.appendChild(investItem);
        
        // 动画显示进度条
        setTimeout(() => {
            investItem.querySelector('.invest-fill').style.width = `${item.percent}%`;
        }, 400 + index * 150);
    });
}

/**
 * 渲染行动建议
 */
function renderActionItems(actions) {
    const actionList = document.getElementById('actionList');
    actionList.innerHTML = '';
    
    actions.forEach((action, index) => {
        const actionItem = document.createElement('div');
        actionItem.className = `action-item priority-${action.priority}`;
        actionItem.style.opacity = '0';
        actionItem.style.transform = 'translateY(20px)';
        actionItem.innerHTML = `
            <span class="action-priority">${action.priority}</span>
            <div class="action-content">
                <h4>${action.title}</h4>
                <p>${action.description}</p>
            </div>
        `;
        actionList.appendChild(actionItem);
        
        // 动画显示
        setTimeout(() => {
            actionItem.style.transition = 'all 0.4s ease';
            actionItem.style.opacity = '1';
            actionItem.style.transform = 'translateY(0)';
        }, 600 + index * 150);
    });
}

// ============================================
// 主逻辑
// ============================================

/**
 * 处理表单提交
 */
function handleFormSubmit(e) {
    e.preventDefault();
    
    // 获取表单数据
    const income = parseFloat(document.getElementById('monthlyIncome').value) || 0;
    const debt = parseFloat(document.getElementById('monthlyDebt').value) || 0;
    const savings = parseFloat(document.getElementById('currentSavings').value) || 0;
    let expense = parseFloat(document.getElementById('monthlyExpense').value);
    
    const city = document.getElementById('city').value;
    const familySize = parseInt(document.getElementById('familySize').value);
    const lifeStage = document.querySelector('input[name="lifeStage"]:checked').value;
    const riskTolerance = parseInt(document.getElementById('riskTolerance').value);
    
    // 验证必填数据
    if (income <= 0) {
        showToast('请输入有效的月收入', 'error');
        return;
    }
    
    // 智能估算生活开支
    if (!expense || expense <= 0) {
        expense = estimateMonthlyExpense(income, city, familySize);
    }
    
    // 构建数据对象
    const data = { income, debt, savings, expense };
    
    // 计算财务指标
    const metrics = calculateFinancialMetrics(data);
    
    // 评估风险等级
    const riskLevel = assessRiskLevel(metrics);
    
    // 计算健康度评分
    const healthScore = calculateHealthScore(metrics);
    
    // 生成资金分配方案
    const allocations = generateAllocation(data, metrics, riskLevel);
    
    // 生成投资建议
    const investmentAdvice = generateInvestmentAdvice(riskLevel, riskTolerance, lifeStage);
    
    // 生成行动建议
    const actionItems = generateActionItems(metrics, riskLevel, data);
    
    // 显示结果面板
    document.querySelector('.result-placeholder').style.display = 'none';
    document.getElementById('resultContent').style.display = 'flex';
    document.getElementById('resultContent').classList.add('fade-in');
    
    // 渲染结果
    renderHealthScore(healthScore);
    renderRiskAssessment(metrics, riskLevel);
    renderAllocationChart(allocations, income);
    renderInvestmentAdvice(investmentAdvice);
    renderActionItems(actionItems);
    
    // 滚动到结果区域
    document.getElementById('resultPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    
    // 保存到本地存储
    saveToLocalStorage(data, metrics, healthScore);
    
    showToast('分析完成！查看您的财务规划方案');
}

/**
 * 重置计算器
 */
function resetCalculator() {
    document.getElementById('financeForm').reset();
    document.querySelector('.result-placeholder').style.display = 'flex';
    document.getElementById('resultContent').style.display = 'none';
    
    // 重置风险偏好滑块显示
    document.getElementById('riskTolerance').value = 3;
    
    // 滚动到输入区域
    document.getElementById('calculator').scrollIntoView({ behavior: 'smooth' });
}

/**
 * 保存结果
 */
function saveResult() {
    // 生成简单的文本报告
    const report = generateTextReport();
    
    // 复制到剪贴板
    navigator.clipboard.writeText(report).then(() => {
        showToast('财务报告已复制到剪贴板！');
    }).catch(() => {
        // 降级方案：使用prompt显示
        showToast('报告生成成功！请手动复制');
        console.log(report);
    });
}

/**
 * 生成文本报告
 */
function generateTextReport() {
    const score = document.getElementById('healthScore').textContent;
    const riskBadge = document.querySelector('.risk-badge');
    const riskLevel = riskBadge ? riskBadge.textContent : '未知';
    
    const allocationItems = document.querySelectorAll('.allocation-item');
    let allocationsText = '';
    allocationItems.forEach(item => {
        const name = item.querySelector('.allocation-item-name').textContent;
        const amount = item.querySelector('.allocation-item-amount').textContent;
        allocationsText += `  · ${name}: ${amount}\n`;
    });
    
    return `
═══════════════════════════════════
       财智规划 - 财务分析报告
═══════════════════════════════════

📊 财务健康度评分: ${score}分
⚠️ 风险等级: ${riskLevel}

💰 月度资金分配建议:
${allocationsText}
───────────────────────────────────
报告生成时间: ${new Date().toLocaleString('zh-CN')}
本报告仅供参考，不构成任何投资建议
═══════════════════════════════════
    `.trim();
}

/**
 * 保存到本地存储
 */
function saveToLocalStorage(data, metrics, healthScore) {
    const record = {
        date: new Date().toISOString(),
        data,
        metrics,
        healthScore: healthScore.total
    };
    
    try {
        const history = JSON.parse(localStorage.getItem('financeHistory') || '[]');
        history.push(record);
        // 只保留最近10条记录
        if (history.length > 10) {
            history.shift();
        }
        localStorage.setItem('financeHistory', JSON.stringify(history));
    } catch (e) {
        console.error('Failed to save to localStorage:', e);
    }
}

/**
 * 加载上次数据
 */
function loadLastData() {
    try {
        const history = JSON.parse(localStorage.getItem('financeHistory') || '[]');
        if (history.length > 0) {
            const last = history[history.length - 1];
            if (last.data) {
                document.getElementById('monthlyIncome').value = last.data.income || '';
                document.getElementById('monthlyDebt').value = last.data.debt || '';
                document.getElementById('currentSavings').value = last.data.savings || '';
                document.getElementById('monthlyExpense').value = last.data.expense || '';
            }
        }
    } catch (e) {
        console.error('Failed to load from localStorage:', e);
    }
}

// ============================================
// 初始化
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // 绑定表单提交
    const form = document.getElementById('financeForm');
    form.addEventListener('submit', handleFormSubmit);
    
    // 加载上次数据（可选，取消注释启用）
    // loadLastData();
    
    // 平滑滚动导航
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            if (href.startsWith('#')) {
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth' });
                }
                
                // 更新活动状态
                document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                link.classList.add('active');
            }
        });
    });
    
    // 输入框格式化
    const numberInputs = document.querySelectorAll('input[type="number"]');
    numberInputs.forEach(input => {
        input.addEventListener('focus', () => {
            input.select();
        });
    });
    
    // 风险偏好滑块提示
    const riskSlider = document.getElementById('riskTolerance');
    riskSlider.addEventListener('input', () => {
        const value = parseInt(riskSlider.value);
        const labels = document.querySelectorAll('.risk-labels span');
        labels.forEach((label, index) => {
            if (index === 0 && value <= 2) {
                label.style.color = 'var(--primary-light)';
            } else if (index === 1 && value === 3) {
                label.style.color = 'var(--primary-light)';
            } else if (index === 2 && value >= 4) {
                label.style.color = 'var(--primary-light)';
            } else {
                label.style.color = 'var(--text-muted)';
            }
        });
    });
    
    // 初始化滑块提示
    riskSlider.dispatchEvent(new Event('input'));
    
    console.log('财智规划已初始化 ✨');
});

// 暴露全局函数
window.resetCalculator = resetCalculator;
window.saveResult = saveResult;

