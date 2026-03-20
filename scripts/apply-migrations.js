#!/usr/bin/env node

/**
 * LX Notes - Aplicador de Migrações Supabase
 *
 * Este script lê os arquivos SQL de migração e os executa no Supabase
 * usando a chave de serviço (service_role).
 *
 * Uso:
 *   1. Adicione SUPABASE_SERVICE_ROLE_KEY ao .env.local
 *   2. Execute: node scripts/apply-migrations.js
 */

import { readFileSync, existsSync } from 'fs';
import { createClient } from '@supabase/supabase-js';
import { parse } from 'dotenv';

// Carregar variáveis de ambiente
const envPath = './.env.local';
if (!existsSync(envPath)) {
  console.error('❌ Arquivo .env.local não encontrado!');
  console.error('   Crie o arquivo com as variáveis do Supabase.');
  process.exit(1);
}

const env = parse(readFileSync(envPath, 'utf8'));

const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'];
const serviceRoleKey = env['SUPABASE_SERVICE_ROLE_KEY'];

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Variáveis de ambiente faltando:');
  if (!supabaseUrl) console.error('   - NEXT_PUBLIC_SUPABASE_URL');
  if (!serviceRoleKey) console.error('   - SUPABASE_SERVICE_ROLE_KEY');
  console.error('\n📝 Como obter a service_role key:');
  console.error('   1. Acesse https://app.supabase.com');
  console.error('   2. Seu projeto → Settings → API');
  console.error('   3. Em "Service Role Key", copie a chave');
  console.error('   4. Adicione ao .env.local: SUPABASE_SERVICE_ROLE_KEY=sua_chave');
  process.exit(1);
}

// Criar cliente Supabase com service_role
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Caminhos das migrações
const migrationsDir = './supabase/migrations';
const migrationFiles = [
  'complete_schema.sql',
];

async function runMigrations() {
  console.log('🚀 Iniciando aplicação de migrações...\n');

  for (const file of migrationFiles) {
    const filePath = `${migrationsDir}/${file}`;

    if (!existsSync(filePath)) {
      console.warn(`⚠️  Arquivo não encontrado: ${filePath}, pulando...`);
      continue;
    }

    console.log(`📄 Executando: ${file}`);

    try {
      const sql = readFileSync(filePath, 'utf8');

      // Executar SQL diretamente via HTTP (simplificado)
      // Para produção, usar a CLI do Supabase ou o dashboard
      console.log('   ⚠️  Por favor, execute este arquivo manualmente no Supabase SQL Editor:');
      console.log(`   📍 Caminho: ${filePath}`);
      console.log('   🔗 Acesse: https://app.supabase.com → SQL Editor → New Query');
      console.log('   ✅ Cole o conteúdo e pressione Ctrl+Enter');

    } catch (error) {
      console.error(`   ❌ Erro ao ler ${file}:`);
      console.error('   ', error.message);
      process.exit(1);
    }
  }

  console.log('\n✅ Script de migração preparado!');
  console.log('\n📝 Próximos passos:');
  console.log('   1. Abra o Supabase SQL Editor');
  console.log('   2. Cole o conteúdo de supabase/migrations/complete_schema.sql');
  console.log('   3. Execute (Ctrl+Enter)');
  console.log('   4. Verifique se as tabelas foram criadas no Table Editor');
}

runMigrations().catch(error => {
  console.error('\n❌ Erro fatal:', error);
  process.exit(1);
});
