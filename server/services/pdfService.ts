import puppeteer from 'puppeteer';
import { db } from '../db';

export class PDFService {
  async generateDriverSettlementReport(driverId: number, startDate: string, endDate: string): Promise<Buffer> {
    const browser = await puppeteer.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    
    // Get driver information
    const driver = await db.selectFrom('drivers')
      .selectAll()
      .where('id', '=', driverId)
      .executeTakeFirst();

    if (!driver) {
      throw new Error('Motorista não encontrado');
    }

    // Get approved freights for the driver in the period
    const freights = await db.selectFrom('freights')
      .leftJoin('vehicles', 'freights.vehicleId', 'vehicles.id')
      .selectAll()
      .where('freights.driverId', '=', driverId)
      .where('freights.status', '=', 'approved')
      .where('freights.freightDate', '>=', startDate)
      .where('freights.freightDate', '<=', endDate)
      .orderBy('freights.freightDate', 'asc')
      .execute();

    // Get expenses for each freight
    const freightExpenses = await Promise.all(
      freights.map(async (freight) => {
        const expenses = await db.selectFrom('freight_expenses')
          .selectAll()
          .where('freightId', '=', freight.id)
          .execute();
        
        const totalExpenses = expenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
        return { ...freight, expenses, totalExpenses };
      })
    );

    // Calculate totals
    const totalCredits = freightExpenses.reduce((sum, f) => sum + parseFloat(f.totalValue || '0'), 0);
    const totalDebits = freightExpenses.reduce((sum, f) => sum + f.totalExpenses, 0);
    const netAmount = totalCredits - totalDebits;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Relatório de Acerto - Motorista</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            margin: 0; 
            padding: 20px;
            font-size: 12px;
            line-height: 1.4;
          }
          .header { 
            text-align: center; 
            margin-bottom: 30px;
            border-bottom: 2px solid #ff6b35;
            padding-bottom: 20px;
          }
          .company-name {
            font-size: 24px;
            font-weight: bold;
            color: #ff6b35;
            margin-bottom: 5px;
          }
          .report-title {
            font-size: 18px;
            margin: 10px 0;
            color: #333;
          }
          .period {
            font-size: 14px;
            color: #666;
          }
          .driver-info {
            background-color: #f8f9fa;
            padding: 15px;
            border-radius: 5px;
            margin-bottom: 20px;
            border-left: 4px solid #ff6b35;
          }
          .driver-info h3 {
            margin: 0 0 10px 0;
            color: #333;
          }
          .table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 20px 0;
            font-size: 11px;
          }
          .table th, .table td { 
            border: 1px solid #ddd; 
            padding: 8px; 
            text-align: left;
            vertical-align: top;
          }
          .table th { 
            background-color: #ff6b35; 
            color: white;
            font-weight: bold;
          }
          .table tr:nth-child(even) {
            background-color: #f9f9f9;
          }
          .total-row { 
            font-weight: bold; 
            background-color: #e8f5e8 !important;
            border-top: 2px solid #28a745;
          }
          .summary {
            margin-top: 30px;
            padding: 20px;
            background-color: #f8f9fa;
            border-radius: 5px;
            border: 1px solid #dee2e6;
          }
          .summary-grid {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 20px;
            margin-top: 15px;
          }
          .summary-item {
            text-align: center;
            padding: 15px;
            background-color: white;
            border-radius: 5px;
            border: 1px solid #ddd;
          }
          .summary-item h4 {
            margin: 0 0 10px 0;
            color: #333;
            font-size: 14px;
          }
          .summary-value {
            font-size: 18px;
            font-weight: bold;
          }
          .credit { color: #28a745; }
          .debit { color: #dc3545; }
          .net { color: #007bff; }
          .currency { text-align: right; }
          .center { text-align: center; }
          .no-data {
            text-align: center;
            padding: 40px;
            color: #666;
            font-style: italic;
          }
          .expense-detail {
            font-size: 10px;
            color: #666;
            margin-top: 5px;
          }
          .invoice-status {
            display: inline-block;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 10px;
            font-weight: bold;
          }
          .with-invoice {
            background-color: #d4edda;
            color: #155724;
          }
          .without-invoice {
            background-color: #f8d7da;
            color: #721c24;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="company-name">LAD TRANSPORTE</div>
          <div class="report-title">RELATÓRIO DE ACERTO DE MOTORISTA</div>
          <div class="period">Período: ${new Date(startDate).toLocaleDateString('pt-BR')} a ${new Date(endDate).toLocaleDateString('pt-BR')}</div>
        </div>
        
        <div class="driver-info">
          <h3>Informações do Motorista</h3>
          <p><strong>Nome:</strong> ${driver.name}</p>
          <p><strong>CPF:</strong> ${driver.document}</p>
          <p><strong>Telefone:</strong> ${driver.phone || 'Não informado'}</p>
          <p><strong>Data de Geração:</strong> ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}</p>
        </div>
        
        ${freightExpenses.length > 0 ? `
        <table class="table">
          <thead>
            <tr>
              <th>Data</th>
              <th>Frete</th>
              <th>Rota</th>
              <th>Veículo</th>
              <th>Tipo</th>
              <th>Km</th>
              <th class="currency">Valor Frete</th>
              <th class="currency">Despesas</th>
              <th class="currency">Valor Líquido</th>
              <th>NF</th>
            </tr>
          </thead>
          <tbody>
            ${freightExpenses.map(freight => {
              const freightValue = parseFloat(freight.totalValue || '0');
              const netValue = freightValue - freight.totalExpenses;
              
              return `
                <tr>
                  <td class="center">${new Date(freight.freightDate).toLocaleDateString('pt-BR')}</td>
                  <td>${freight.freightNumber}</td>
                  <td>${freight.origin} → ${freight.destination}</td>
                  <td>${freight.licensePlate || 'N/A'}</td>
                  <td>${freight.freightType === 'jbs' ? 'JBS' : 'Gado Magro'}</td>
                  <td class="center">${freight.kilometers || 0}</td>
                  <td class="currency">R$ ${freightValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                  <td class="currency">R$ ${freight.totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                  <td class="currency">R$ ${netValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                  <td class="center">
                    <span class="${freight.hasInvoice ? 'with-invoice' : 'without-invoice'} invoice-status">
                      ${freight.hasInvoice ? 'COM NF' : 'SEM NF'}
                    </span>
                  </td>
                </tr>
                ${freight.expenses.length > 0 ? `
                <tr>
                  <td colspan="10" class="expense-detail">
                    <strong>Despesas:</strong> 
                    ${freight.expenses.map(exp => `${exp.category}: R$ ${parseFloat(exp.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`).join(' | ')}
                  </td>
                </tr>
                ` : ''}
              `;
            }).join('')}
            <tr class="total-row">
              <td colspan="6"><strong>TOTAL GERAL</strong></td>
              <td class="currency"><strong>R$ ${totalCredits.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></td>
              <td class="currency"><strong>R$ ${totalDebits.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></td>
              <td class="currency"><strong>R$ ${netAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></td>
              <td></td>
            </tr>
          </tbody>
        </table>
        ` : `
        <div class="no-data">
          <p>Nenhum frete aprovado encontrado para o período selecionado.</p>
        </div>
        `}
        
        <div class="summary">
          <h3>Resumo Financeiro</h3>
          <div class="summary-grid">
            <div class="summary-item">
              <h4>Total de Créditos</h4>
              <div class="summary-value credit">R$ ${totalCredits.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
              <small>${freightExpenses.length} frete(s) aprovado(s)</small>
            </div>
            <div class="summary-item">
              <h4>Total de Débitos</h4>
              <div class="summary-value debit">R$ ${totalDebits.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
              <small>Despesas da viagem</small>
            </div>
            <div class="summary-item">
              <h4>Valor Líquido a Receber</h4>
              <div class="summary-value net">R$ ${netAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
              <small>${netAmount >= 0 ? 'A receber' : 'Saldo devedor'}</small>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
    
    await page.setContent(htmlContent);
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '15mm', bottom: '15mm', left: '10mm', right: '10mm' }
    });
    
    await browser.close();
    return pdf;
  }

  async generateCompanyFinancialReport(startDate: string, endDate: string): Promise<Buffer> {
    const browser = await puppeteer.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    
    // Get approved freights in the period
    const freights = await db.selectFrom('freights')
      .leftJoin('drivers', 'freights.driverId', 'drivers.id')
      .selectAll()
      .where('freights.status', '=', 'approved')
      .where('freights.freightDate', '>=', startDate)
      .where('freights.freightDate', '<=', endDate)
      .orderBy('freights.freightDate', 'asc')
      .execute();

    // Get all expenses for the freights
    const allExpenses = await db.selectFrom('freight_expenses')
      .selectAll()
      .where('freightId', 'in', freights.map(f => f.id))
      .execute();

    // Calculate totals by freight type
    const jbsFreights = freights.filter(f => f.freightType === 'jbs');
    const gadoMagroFreights = freights.filter(f => f.freightType === 'gado_magro');

    const jbsRevenue = jbsFreights.reduce((sum, f) => sum + parseFloat(f.totalValue || '0'), 0);
    const gadoMagroRevenue = gadoMagroFreights.reduce((sum, f) => sum + parseFloat(f.totalValue || '0'), 0);
    const totalRevenue = jbsRevenue + gadoMagroRevenue;

    const totalExpenses = allExpenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
    const netProfit = totalRevenue - totalExpenses;

    // Group expenses by category
    const expensesByCategory = allExpenses.reduce((acc, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + parseFloat(exp.amount);
      return acc;
    }, {} as Record<string, number>);

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Relatório Financeiro Gerencial</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            margin: 0; 
            padding: 20px;
            font-size: 12px;
            line-height: 1.4;
          }
          .header { 
            text-align: center; 
            margin-bottom: 30px;
            border-bottom: 2px solid #ff6b35;
            padding-bottom: 20px;
          }
          .company-name {
            font-size: 24px;
            font-weight: bold;
            color: #ff6b35;
            margin-bottom: 5px;
          }
          .report-title {
            font-size: 18px;
            margin: 10px 0;
            color: #333;
          }
          .period {
            font-size: 14px;
            color: #666;
          }
          .summary-cards { 
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 20px;
            margin: 30px 0;
          }
          .card { 
            border: 1px solid #ddd; 
            padding: 20px; 
            text-align: center;
            border-radius: 8px;
            background-color: #f8f9fa;
          }
          .card h3 {
            margin: 0 0 15px 0;
            font-size: 16px;
            color: #333;
          }
          .card-value {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 5px;
          }
          .revenue { color: #28a745; }
          .expense { color: #dc3545; }
          .profit { color: #007bff; }
          .table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 20px 0;
            font-size: 11px;
          }
          .table th, .table td { 
            border: 1px solid #ddd; 
            padding: 8px; 
            text-align: left;
          }
          .table th { 
            background-color: #ff6b35; 
            color: white;
            font-weight: bold;
          }
          .table tr:nth-child(even) {
            background-color: #f9f9f9;
          }
          .currency { text-align: right; }
          .center { text-align: center; }
          .section-title {
            font-size: 16px;
            font-weight: bold;
            margin: 30px 0 15px 0;
            color: #333;
            border-bottom: 1px solid #ddd;
            padding-bottom: 5px;
          }
          .expense-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin: 20px 0;
          }
          .expense-category {
            background-color: #f8f9fa;
            padding: 15px;
            border-radius: 5px;
            border-left: 4px solid #ff6b35;
          }
          .expense-category h4 {
            margin: 0 0 10px 0;
            color: #333;
          }
          .freight-type-summary {
            background-color: #e8f5e8;
            padding: 15px;
            border-radius: 5px;
            margin: 10px 0;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="company-name">LAD TRANSPORTE</div>
          <div class="report-title">RELATÓRIO FINANCEIRO GERENCIAL</div>
          <div class="period">Período: ${new Date(startDate).toLocaleDateString('pt-BR')} a ${new Date(endDate).toLocaleDateString('pt-BR')}</div>
          <div style="margin-top: 10px; font-size: 12px; color: #666;">
            Gerado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}
          </div>
        </div>
        
        <div class="summary-cards">
          <div class="card">
            <h3>Receitas Totais</h3>
            <div class="card-value revenue">R$ ${totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
            <small>${freights.length} frete(s) aprovado(s)</small>
          </div>
          <div class="card">
            <h3>Despesas Totais</h3>
            <div class="card-value expense">R$ ${totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
            <small>Despesas operacionais</small>
          </div>
          <div class="card">
            <h3>Lucro Líquido</h3>
            <div class="card-value profit">R$ ${netProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
            <small>${totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : '0'}% margem</small>
          </div>
        </div>
        
        <div class="section-title">Análise por Tipo de Frete</div>
        <table class="table">
          <thead>
            <tr>
              <th>Tipo de Frete</th>
              <th class="center">Quantidade</th>
              <th class="currency">Receita Total</th>
              <th class="currency">Receita Média</th>
              <th>Participação</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>JBS (Planilha)</strong></td>
              <td class="center">${jbsFreights.length}</td>
              <td class="currency">R$ ${jbsRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
              <td class="currency">R$ ${jbsFreights.length > 0 ? (jbsRevenue / jbsFreights.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '0,00'}</td>
              <td>${totalRevenue > 0 ? ((jbsRevenue / totalRevenue) * 100).toFixed(1) : '0'}%</td>
            </tr>
            <tr>
              <td><strong>Gado Magro (Manual)</strong></td>
              <td class="center">${gadoMagroFreights.length}</td>
              <td class="currency">R$ ${gadoMagroRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
              <td class="currency">R$ ${gadoMagroFreights.length > 0 ? (gadoMagroRevenue / gadoMagroFreights.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '0,00'}</td>
              <td>${totalRevenue > 0 ? ((gadoMagroRevenue / totalRevenue) * 100).toFixed(1) : '0'}%</td>
            </tr>
          </tbody>
        </table>

        ${Object.keys(expensesByCategory).length > 0 ? `
        <div class="section-title">Despesas por Categoria</div>
        <div class="expense-grid">
          ${Object.entries(expensesByCategory).map(([category, amount]) => `
            <div class="expense-category">
              <h4>${category}</h4>
              <div style="font-size: 18px; font-weight: bold; color: #dc3545;">
                R$ ${amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </div>
              <small>${totalExpenses > 0 ? ((amount / totalExpenses) * 100).toFixed(1) : '0'}% do total</small>
            </div>
          `).join('')}
        </div>
        ` : ''}

        <div class="section-title">Resumo Operacional</div>
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
            <div>
              <h4>Indicadores de Performance</h4>
              <p><strong>Total de Fretes:</strong> ${freights.length}</p>
              <p><strong>Receita Média por Frete:</strong> R$ ${freights.length > 0 ? (totalRevenue / freights.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '0,00'}</p>
              <p><strong>Despesa Média por Frete:</strong> R$ ${freights.length > 0 ? (totalExpenses / freights.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '0,00'}</p>
            </div>
            <div>
              <h4>Análise Financeira</h4>
              <p><strong>Margem de Lucro:</strong> ${totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(2) : '0'}%</p>
              <p><strong>Índice de Despesas:</strong> ${totalRevenue > 0 ? ((totalExpenses / totalRevenue) * 100).toFixed(2) : '0'}%</p>
              <p><strong>ROI Operacional:</strong> ${totalExpenses > 0 ? ((netProfit / totalExpenses) * 100).toFixed(2) : '0'}%</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
    
    await page.setContent(htmlContent);
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '15mm', bottom: '15mm', left: '10mm', right: '10mm' }
    });
    
    await browser.close();
    return pdf;
  }
}