import ExcelJS from 'exceljs';

export class ExcelService {
  async parseExcelFile(buffer: Buffer, type: string): Promise<any[]> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    
    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) {
      throw new Error('No worksheet found in Excel file');
    }

    const results: any[] = [];
    const headers: string[] = [];
    
    // Get headers from first row
    const headerRow = worksheet.getRow(1);
    headerRow.eachCell((cell, colNumber) => {
      headers[colNumber] = String(cell.value).toLowerCase().trim();
    });

    // Process data rows
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      const rowData: any = {};
      
      row.eachCell((cell, colNumber) => {
        const header = headers[colNumber];
        if (header) {
          rowData[header] = cell.value;
        }
      });
      
      if (Object.keys(rowData).length > 0) {
        const normalizedData = this.normalizeDataByType(rowData, type);
        results.push(normalizedData);
      }
    }

    return results;
  }

  async generateTemplate(type: string): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Template');

    let headers: string[] = [];
    let sampleData: any = {};

    switch (type) {
      case 'customers':
        headers = ['nome', 'documento', 'email', 'telefone', 'endereco', 'cidade', 'estado', 'cep'];
        sampleData = {
          nome: 'Empresa ABC Ltda',
          documento: '12.345.678/0001-90',
          email: 'contato@empresaabc.com',
          telefone: '(11) 9999-9999',
          endereco: 'Rua das Flores, 123',
          cidade: 'São Paulo',
          estado: 'SP',
          cep: '01234-567'
        };
        break;
      
      case 'drivers':
        headers = ['nome', 'documento', 'cnh', 'categoria_cnh', 'telefone', 'email', 'endereco', 'cidade', 'estado'];
        sampleData = {
          nome: 'João Silva',
          documento: '123.456.789-00',
          cnh: '12345678901',
          categoria_cnh: 'D',
          telefone: '(11) 9999-9999',
          email: 'joao@email.com',
          endereco: 'Rua dos Motoristas, 456',
          cidade: 'São Paulo',
          estado: 'SP'
        };
        break;
      
      case 'vehicles':
        headers = ['placa', 'modelo', 'marca', 'ano', 'capacidade', 'combustivel'];
        sampleData = {
          placa: 'ABC-1234',
          modelo: 'Cargo',
          marca: 'Ford',
          ano: 2020,
          capacidade: 5000.00,
          combustivel: 'Diesel'
        };
        break;
      
      case 'orders':
        headers = ['cliente_id', 'motorista_id', 'veiculo_id', 'origem', 'cidade_origem', 'estado_origem', 
                 'destino', 'cidade_destino', 'estado_destino', 'distancia', 'valor', 'situacao', 
                 'data_coleta', 'data_entrega', 'observacoes'];
        sampleData = {
          cliente_id: 1,
          motorista_id: 1,
          veiculo_id: 1,
          origem: 'Rua A, 123',
          cidade_origem: 'São Paulo',
          estado_origem: 'SP',
          destino: 'Rua B, 456',
          cidade_destino: 'Rio de Janeiro',
          estado_destino: 'RJ',
          distancia: 450.5,
          valor: 2500.00,
          situacao: 'pending',
          data_coleta: '2024-12-01',
          data_entrega: '2024-12-02',
          observacoes: 'Entrega urgente'
        };
        break;
      
      case 'expenses':
        headers = ['fornecedor_id', 'descricao', 'valor', 'categoria', 'data_despesa', 'data_pagamento', 'numero_nf', 'observacoes'];
        sampleData = {
          fornecedor_id: 1,
          descricao: 'Abastecimento caminhão',
          valor: 500.00,
          categoria: 'combustivel',
          data_despesa: '2024-12-01',
          data_pagamento: '2024-12-05',
          numero_nf: '000123',
          observacoes: 'Posto Shell'
        };
        break;
    }

    // Add headers
    worksheet.addRow(headers);
    
    // Style headers
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '1976D2' }
    };
    headerRow.font = { color: { argb: 'FFFFFF' }, bold: true };

    // Add sample data row
    const sampleRow = headers.map(header => sampleData[header] || '');
    worksheet.addRow(sampleRow);

    // Auto-fit columns
    worksheet.columns.forEach(column => {
      column.width = 15;
    });

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  async exportData(type: string, data: any[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Dados');

    if (data.length === 0) {
      worksheet.addRow(['Nenhum dado encontrado']);
      const buffer = await workbook.xlsx.writeBuffer();
      return Buffer.from(buffer);
    }

    let headers: string[] = [];

    switch (type) {
      case 'customers':
        headers = ['ID', 'Nome', 'Documento', 'Email', 'Telefone', 'Cidade', 'Estado', 'Criado em'];
        data.forEach(item => {
          worksheet.addRow([
            item.id,
            item.name,
            item.document,
            item.email,
            item.phone,
            item.city,
            item.state,
            item.createdAt
          ]);
        });
        break;
      
      case 'drivers':
        headers = ['ID', 'Nome', 'Documento', 'CNH', 'Categoria', 'Telefone', 'Email', 'Cidade', 'Estado', 'Criado em'];
        data.forEach(item => {
          worksheet.addRow([
            item.id,
            item.name,
            item.document,
            item.licenseNumber,
            item.licenseCategory,
            item.phone,
            item.email,
            item.city,
            item.state,
            item.createdAt
          ]);
        });
        break;
      
      case 'vehicles':
        headers = ['ID', 'Placa', 'Modelo', 'Marca', 'Ano', 'Capacidade', 'Combustível', 'Criado em'];
        data.forEach(item => {
          worksheet.addRow([
            item.id,
            item.licensePlate,
            item.model,
            item.brand,
            item.year,
            item.capacity,
            item.fuelType,
            item.createdAt
          ]);
        });
        break;
      
      case 'orders':
        headers = ['ID', 'Número', 'Cliente', 'Motorista', 'Veículo', 'Origem', 'Destino', 'Status', 'Valor', 'Criado em'];
        data.forEach(item => {
          worksheet.addRow([
            item.id,
            item.orderNumber,
            item.customer?.name || '',
            item.driver?.name || '',
            item.vehicle?.licensePlate || '',
            `${item.originCity}, ${item.originState}`,
            `${item.destinationCity}, ${item.destinationState}`,
            item.status,
            item.value,
            item.createdAt
          ]);
        });
        break;
      
      case 'freights':
        headers = ['ID', 'Número', 'Motorista', 'Veículo', 'Tipo', 'Origem', 'Destino', 'Km', 'Preço/Km', 'Valor Total', 'Status', 'Data', 'Aprovado em'];
        data.forEach(item => {
          worksheet.addRow([
            item.id,
            item.freightNumber,
            item.driver?.name || '',
            item.vehicle?.licensePlate || '',
            item.vehicleType,
            item.origin,
            item.destination,
            item.kilometers,
            `R$ ${item.pricePerKm}`,
            `R$ ${item.totalValue}`,
            item.status === 'pending' ? 'Pendente' : item.status === 'approved' ? 'Aprovado' : 'Rejeitado',
            item.freightDate,
            item.approvedAt || ''
          ]);
        });
        break;
      
      case 'deliveries':
        headers = ['Tipo', 'Número', 'Origem', 'Destino', 'Motorista', 'Veículo', 'Valor', 'Data', 'Status'];
        data.forEach(item => {
          worksheet.addRow([
            item.tipo,
            item.numero,
            item.origem,
            item.destino,
            item.motorista,
            item.veiculo,
            item.valor,
            item.data,
            item.status
          ]);
        });
        break;
      
      case 'expenses':
        headers = ['ID', 'Fornecedor', 'Descrição', 'Valor', 'Categoria', 'Data da Despesa', 'Data de Pagamento', 'Status', 'Número NF', 'Observações', 'Criado em'];
        data.forEach(item => {
          worksheet.addRow([
            item.id,
            item.supplier?.name || 'N/A',
            item.description,
            `R$ ${item.amount}`,
            item.category,
            item.expenseDate ? new Date(item.expenseDate).toLocaleDateString('pt-BR') : '',
            item.paymentDate ? new Date(item.paymentDate).toLocaleDateString('pt-BR') : '',
            item.status === 'pending' ? 'Pendente' : 
            item.status === 'approved' ? 'Aprovada' : 
            item.status === 'rejected' ? 'Rejeitada' : 
            item.status === 'paid' ? 'Pago' : 'Atrasado',
            item.invoiceNumber || '',
            item.notes || '',
            new Date(item.createdAt).toLocaleDateString('pt-BR')
          ]);
        });
        break;
    }

    // Add headers
    worksheet.insertRow(1, headers);
    
    // Style headers
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '1976D2' }
    };
    headerRow.font = { color: { argb: 'FFFFFF' }, bold: true };

    // Auto-fit columns
    worksheet.columns.forEach(column => {
      column.width = 15;
    });

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  private normalizeDataByType(data: any, type: string): any {
    switch (type) {
      case 'customers':
        return {
          name: data.nome || data.name || data.cliente,
          document: data.documento || data.document || data.cpf_cnpj,
          email: data.email || data.e_mail,
          phone: data.telefone || data.phone || data.fone,
          address: data.endereco || data.address,
          city: data.cidade || data.city,
          state: data.estado || data.state || data.uf,
          zipCode: data.cep || data.zipcode || data.zip_code,
        };
      
      case 'drivers':
        return {
          name: data.nome || data.name || data.motorista,
          document: data.documento || data.document || data.cpf,
          licenseNumber: data.cnh || data.licensenumber || data.license_number,
          licenseCategory: data.categoria_cnh || data.licensecategory || data.license_category,
          phone: data.telefone || data.phone || data.fone,
          email: data.email || data.e_mail,
          address: data.endereco || data.address,
          city: data.cidade || data.city,
          state: data.estado || data.state || data.uf,
        };
      
      case 'vehicles':
        return {
          licensePlate: data.placa || data.licenseplate || data.license_plate,
          model: data.modelo || data.model,
          brand: data.marca || data.brand,
          year: data.ano ? parseInt(data.ano) : (data.year ? parseInt(data.year) : undefined),
          capacity: data.capacidade ? parseFloat(data.capacidade) : (data.capacity ? parseFloat(data.capacity) : undefined),
          fuelType: data.combustivel || data.fueltype || data.fuel_type,
        };
      
      case 'orders':
        return {
          customerId: data.cliente_id ? parseInt(data.cliente_id) : (data.customerid ? parseInt(data.customerid) : undefined),
          driverId: data.motorista_id ? parseInt(data.motorista_id) : (data.driverid ? parseInt(data.driverid) : undefined),
          vehicleId: data.veiculo_id ? parseInt(data.veiculo_id) : (data.vehicleid ? parseInt(data.vehicleid) : undefined),
          originAddress: data.origem || data.originaddress || data.origin_address,
          originCity: data.cidade_origem || data.origincity || data.origin_city,
          originState: data.estado_origem || data.originstate || data.origin_state,
          destinationAddress: data.destino || data.destinationaddress || data.destination_address,
          destinationCity: data.cidade_destino || data.destinationcity || data.destination_city,
          destinationState: data.estado_destino || data.destinationstate || data.destination_state,
          distance: data.distancia ? parseFloat(data.distancia) : (data.distance ? parseFloat(data.distance) : undefined),
          value: data.valor ? parseFloat(data.valor) : (data.value ? parseFloat(data.value) : undefined),
          status: data.situacao || data.status || 'pending',
          pickupDate: data.data_coleta || data.pickupdate || data.pickup_date,
          deliveryDate: data.data_entrega || data.deliverydate || data.delivery_date,
          notes: data.observacoes || data.notes || data.obs,
        };
      
      case 'expenses':
        return {
          supplierId: data.fornecedor_id ? parseInt(data.fornecedor_id) : (data.supplierid ? parseInt(data.supplierid) : undefined),
          description: data.descricao || data.description,
          amount: data.valor ? parseFloat(data.valor) : (data.amount ? parseFloat(data.amount) : undefined),
          category: data.categoria || data.category || 'outros',
          expenseDate: data.data_despesa || data.expensedate || data.expense_date,
          paymentDate: data.data_pagamento || data.paymentdate || data.payment_date,
          invoiceNumber: data.numero_nf || data.invoicenumber || data.invoice_number,
          notes: data.observacoes || data.notes || data.obs,
        };
      
      default:
        return data;
    }
  }

  async parseFreightPricesFile(buffer: Buffer): Promise<any[]> {
    try {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);
      
      const worksheet = workbook.getWorksheet(1);
      if (!worksheet) {
        throw new Error('Nenhuma planilha encontrada no arquivo Excel');
      }

      const results: any[] = [];
      
      // Find header row to understand the structure
      let headerRowNumber = 1;
      let headerRow = worksheet.getRow(headerRowNumber);
      
      // Try to find the actual header row (sometimes it's not the first)
      for (let i = 1; i <= 5; i++) {
        const testRow = worksheet.getRow(i);
        const firstCell = testRow.getCell(1).value;
        if (firstCell && (
          String(firstCell).toLowerCase().includes('faixa') ||
          String(firstCell).toLowerCase().includes('km') ||
          String(firstCell).toLowerCase().includes('distancia')
        )) {
          headerRowNumber = i;
          headerRow = testRow;
          break;
        }
      }
      
      // Process data rows starting after header
      const startRow = headerRowNumber + 1;
      const maxRows = worksheet.rowCount || 1000; // fallback to 1000 if rowCount is undefined
      
      for (let rowNumber = startRow; rowNumber <= maxRows; rowNumber++) {
        const row = worksheet.getRow(rowNumber);
        
        // Skip empty rows
        const firstCellValue = row.getCell(1).value;
        if (!firstCellValue) continue;
        
        // Try to parse the first column as kilometers
        const kilometers = this.parseNumericValue(firstCellValue);
        if (!kilometers || kilometers <= 0) continue;
        
        // Parse the price columns - adapt to different formats
        const col2 = this.parseNumericValue(row.getCell(2).value);
        const col3 = this.parseNumericValue(row.getCell(3).value);
        const col4 = this.parseNumericValue(row.getCell(4).value);
        
        // Create entry if we have at least one price
        if (col2 || col3 || col4) {
          results.push({
            kilometers,
            truckPrice: col2 || null,
            carreta22Price: col3 || null,
            carreta27Price: col4 || null,
          });
        }
      }

      if (results.length === 0) {
        throw new Error('Nenhum dado válido encontrado no arquivo. Verifique se as colunas estão no formato: Faixa(km), Truck, Carreta22, Carreta27');
      }

      return results;
    } catch (error) {
      console.error('Error parsing Excel file:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
      throw new Error(`Erro ao processar arquivo Excel: ${errorMessage}`);
    }
  }

  private parseNumericValue(value: any): number | null {
    if (value === null || value === undefined || value === '') return null;
    
    // If it's already a number, return it
    if (typeof value === 'number') {
      return isNaN(value) ? null : value;
    }
    
    let stringValue = String(value).trim();
    
    // Handle empty strings after trim
    if (stringValue === '') return null;
    
    // Remove currency symbols and common text
    stringValue = stringValue
      .replace(/R\$\s*/gi, '')
      .replace(/USD\s*/gi, '')
      .replace(/\s+/g, '')  // Remove all spaces
      .replace(/[^\d,.-]/g, ''); // Keep only digits, commas, dots, and minus
    
    // Handle Brazilian format (e.g., "1.234,56" -> "1234.56")
    if (stringValue.includes(',') && stringValue.includes('.')) {
      // If both comma and dot are present, assume dot is thousands separator
      const lastCommaIndex = stringValue.lastIndexOf(',');
      const lastDotIndex = stringValue.lastIndexOf('.');
      
      if (lastCommaIndex > lastDotIndex) {
        // Comma is decimal separator (Brazilian format)
        stringValue = stringValue.replace(/\./g, '').replace(',', '.');
      } else {
        // Dot is decimal separator (US format)
        stringValue = stringValue.replace(/,/g, '');
      }
    } else if (stringValue.includes(',')) {
      // Only comma present - could be decimal separator
      const commaIndex = stringValue.lastIndexOf(',');
      const afterComma = stringValue.substring(commaIndex + 1);
      
      // If there are exactly 2 digits after comma, it's likely decimal
      if (afterComma.length === 2) {
        stringValue = stringValue.replace(',', '.');
      } else {
        // Otherwise, it's likely thousands separator
        stringValue = stringValue.replace(/,/g, '');
      }
    }
    
    const numericValue = parseFloat(stringValue);
    return isNaN(numericValue) ? null : numericValue;
  }
}
