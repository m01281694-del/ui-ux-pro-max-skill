//+------------------------------------------------------------------+
//| MT5Bridge.mq5                                                    |
//| Exporte les données de marché de MT5 vers des fichiers lus par   |
//| le moteur Python « MT5 Analyst », et affiche son analyse.        |
//|                                                                  |
//| SÉCURITÉ : cet EA ne contient AUCUNE fonction de trading         |
//| (pas d'OrderSend, pas de CTrade). Il ne peut passer aucun ordre, |
//| sur aucun compte. Laisse le bouton « Algo Trading » désactivé.   |
//+------------------------------------------------------------------+
#property copyright "MT5 Analyst"
#property version   "1.00"
#property description "Pont de données MT5 -> MT5 Analyst (lecture seule, aucun ordre)"

input string InpSymbols     = "XAUUSD";        // Symboles (séparés par des virgules, nom exact du broker)
input string InpTimeframes  = "M5,M15,H1,H4";  // Unités de temps exportées
input int    InpBars        = 1000;            // Bougies clôturées exportées en continu
input int    InpIntervalSec = 5;               // Fréquence d'export (secondes)
input int    InpHistoryBars = 0;               // >0 : exporte un long historique au démarrage (backtest)
input string InpFolder      = "MT5Bridge";     // Sous-dossier de Common\Files

string          g_symbols[];
string          g_tfnames[];
ENUM_TIMEFRAMES g_tfs[];

//+------------------------------------------------------------------+
ENUM_TIMEFRAMES TfFromString(const string s)
  {
   if(s=="M1")  return PERIOD_M1;
   if(s=="M5")  return PERIOD_M5;
   if(s=="M15") return PERIOD_M15;
   if(s=="M30") return PERIOD_M30;
   if(s=="H1")  return PERIOD_H1;
   if(s=="H4")  return PERIOD_H4;
   if(s=="D1")  return PERIOD_D1;
   return PERIOD_CURRENT;
  }

//+------------------------------------------------------------------+
int SplitTrim(const string text, string &out[])
  {
   string parts[];
   int n = StringSplit(text, ',', parts);
   ArrayResize(out, 0);
   for(int i = 0; i < n; i++)
     {
      string p = parts[i];
      StringTrimLeft(p);
      StringTrimRight(p);
      if(StringLen(p) > 0)
        {
         int k = ArraySize(out);
         ArrayResize(out, k + 1);
         out[k] = p;
        }
     }
   return ArraySize(out);
  }

//+------------------------------------------------------------------+
string JsonEscape(string s)
  {
   StringReplace(s, "\\", "\\\\");
   StringReplace(s, "\"", "\\\"");
   return s;
  }

//+------------------------------------------------------------------+
//| Écriture atomique : fichier temporaire puis renommage            |
//+------------------------------------------------------------------+
bool WriteAtomic(const string name, const string content)
  {
   string tmp = InpFolder + "\\" + name + ".tmp";
   string dst = InpFolder + "\\" + name;
   int h = FileOpen(tmp, FILE_WRITE | FILE_TXT | FILE_ANSI | FILE_COMMON);
   if(h == INVALID_HANDLE)
     {
      PrintFormat("MT5Bridge : impossible d'écrire %s (erreur %d)", tmp, GetLastError());
      return false;
     }
   FileWriteString(h, content);
   FileClose(h);
   if(!FileMove(tmp, FILE_COMMON, dst, FILE_COMMON | FILE_REWRITE))
     {
      PrintFormat("MT5Bridge : renommage %s impossible (erreur %d)", dst, GetLastError());
      return false;
     }
   return true;
  }

//+------------------------------------------------------------------+
//| Bougies CLÔTURÉES uniquement (on commence à l'index 1)           |
//+------------------------------------------------------------------+
bool ExportBars(const string sym, const ENUM_TIMEFRAMES tf, const string tfname,
                const int count, const string prefix)
  {
   MqlRates r[];
   int n = CopyRates(sym, tf, 1, count, r);
   if(n <= 0)
     {
      PrintFormat("MT5Bridge : aucune bougie pour %s %s (erreur %d)", sym, tfname, GetLastError());
      return false;
     }
   int dg = (int)SymbolInfoInteger(sym, SYMBOL_DIGITS);
   string s = "time,open,high,low,close,tick_volume,spread,real_volume\n";
   for(int i = 0; i < n; i++)
     {
      string line = IntegerToString((long)r[i].time) + "," +
                    DoubleToString(r[i].open, dg) + "," +
                    DoubleToString(r[i].high, dg) + "," +
                    DoubleToString(r[i].low, dg) + "," +
                    DoubleToString(r[i].close, dg) + "," +
                    IntegerToString(r[i].tick_volume) + "," +
                    IntegerToString(r[i].spread) + "," +
                    IntegerToString(r[i].real_volume) + "\n";
      StringAdd(s, line);
     }
   if(prefix == "history")
      PrintFormat("MT5Bridge : historique %s %s = %d bougies", sym, tfname, n);
   return WriteAtomic(prefix + "_" + sym + "_" + tfname + ".csv", s);
  }

//+------------------------------------------------------------------+
bool ExportSymbol(const string sym)
  {
   MqlTick tk;
   if(!SymbolInfoTick(sym, tk))
      return false;
   int dg = (int)SymbolInfoInteger(sym, SYMBOL_DIGITS);
   string s = "{";
   s += "\"symbol\":\"" + JsonEscape(sym) + "\",";
   s += "\"bid\":" + DoubleToString(tk.bid, dg) + ",";
   s += "\"ask\":" + DoubleToString(tk.ask, dg) + ",";
   s += "\"tick_time\":" + IntegerToString((long)tk.time) + ",";
   s += "\"spread_points\":" + IntegerToString(SymbolInfoInteger(sym, SYMBOL_SPREAD)) + ",";
   s += "\"point\":" + DoubleToString(SymbolInfoDouble(sym, SYMBOL_POINT), 10) + ",";
   s += "\"digits\":" + IntegerToString(dg) + ",";
   s += "\"contract_size\":" + DoubleToString(SymbolInfoDouble(sym, SYMBOL_TRADE_CONTRACT_SIZE), 4) + ",";
   s += "\"tick_size\":" + DoubleToString(SymbolInfoDouble(sym, SYMBOL_TRADE_TICK_SIZE), 10) + ",";
   s += "\"tick_value\":" + DoubleToString(SymbolInfoDouble(sym, SYMBOL_TRADE_TICK_VALUE), 10) + ",";
   s += "\"volume_min\":" + DoubleToString(SymbolInfoDouble(sym, SYMBOL_VOLUME_MIN), 4) + ",";
   s += "\"volume_step\":" + DoubleToString(SymbolInfoDouble(sym, SYMBOL_VOLUME_STEP), 4) + ",";
   s += "\"volume_max\":" + DoubleToString(SymbolInfoDouble(sym, SYMBOL_VOLUME_MAX), 4) + ",";
   s += "\"currency_profit\":\"" + JsonEscape(SymbolInfoString(sym, SYMBOL_CURRENCY_PROFIT)) + "\"";
   s += "}";
   return WriteAtomic("symbol_" + sym + ".json", s);
  }

//+------------------------------------------------------------------+
bool ExportAccount()
  {
   string s = "{";
   s += "\"login\":" + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + ",";
   s += "\"server\":\"" + JsonEscape(AccountInfoString(ACCOUNT_SERVER)) + "\",";
   s += "\"company\":\"" + JsonEscape(AccountInfoString(ACCOUNT_COMPANY)) + "\",";
   s += "\"currency\":\"" + JsonEscape(AccountInfoString(ACCOUNT_CURRENCY)) + "\",";
   s += "\"balance\":" + DoubleToString(AccountInfoDouble(ACCOUNT_BALANCE), 2) + ",";
   s += "\"equity\":" + DoubleToString(AccountInfoDouble(ACCOUNT_EQUITY), 2) + ",";
   s += "\"leverage\":" + IntegerToString(AccountInfoInteger(ACCOUNT_LEVERAGE)) + ",";
   // 0 = démo, 1 = concours, 2 = réel
   s += "\"trade_mode\":" + IntegerToString(AccountInfoInteger(ACCOUNT_TRADE_MODE)) + ",";
   s += "\"server_time\":" + IntegerToString((long)TimeCurrent()) + ",";
   s += "\"gmt_offset\":" + IntegerToString((long)(TimeCurrent() - TimeGMT())) + ",";
   s += "\"connected\":" + (TerminalInfoInteger(TERMINAL_CONNECTED) ? "true" : "false");
   s += "}";
   return WriteAtomic("account.json", s);
  }

//+------------------------------------------------------------------+
void ExportAll()
  {
   for(int i = 0; i < ArraySize(g_symbols); i++)
     {
      ExportSymbol(g_symbols[i]);
      for(int j = 0; j < ArraySize(g_tfs); j++)
         ExportBars(g_symbols[i], g_tfs[j], g_tfnames[j], InpBars, "bars");
     }
   ExportAccount();   // écrit en dernier : sert de « battement de cœur »
  }

//+------------------------------------------------------------------+
//| Affiche sur le graphique l'analyse écrite par le moteur Python   |
//+------------------------------------------------------------------+
void ShowAnalysis()
  {
   string name = InpFolder + "\\analysis_" + _Symbol + ".txt";
   if(!FileIsExist(name, FILE_COMMON))
     {
      Comment("MT5Bridge actif - en attente du moteur MT5 Analyst...\n(aucun ordre n'est passé par cet EA)");
      return;
     }
   int h = FileOpen(name, FILE_READ | FILE_TXT | FILE_ANSI | FILE_COMMON | FILE_SHARE_READ | FILE_SHARE_WRITE);
   if(h == INVALID_HANDLE)
      return;
   string s = "";
   while(!FileIsEnding(h))
      s += FileReadString(h) + "\n";
   FileClose(h);
   Comment(s);
  }

//+------------------------------------------------------------------+
int OnInit()
  {
   if(SplitTrim(InpSymbols, g_symbols) == 0)
     {
      Print("MT5Bridge : aucun symbole");
      return INIT_PARAMETERS_INCORRECT;
     }
   for(int i = 0; i < ArraySize(g_symbols); i++)
     {
      if(!SymbolSelect(g_symbols[i], true))
        {
         PrintFormat("MT5Bridge : symbole introuvable chez ce broker : %s", g_symbols[i]);
         return INIT_PARAMETERS_INCORRECT;
        }
     }
   int nt = SplitTrim(InpTimeframes, g_tfnames);
   ArrayResize(g_tfs, nt);
   for(int j = 0; j < nt; j++)
     {
      g_tfs[j] = TfFromString(g_tfnames[j]);
      if(g_tfs[j] == PERIOD_CURRENT)
        {
         PrintFormat("MT5Bridge : unité de temps inconnue : %s", g_tfnames[j]);
         return INIT_PARAMETERS_INCORRECT;
        }
     }
   FolderCreate(InpFolder, FILE_COMMON);
   PrintFormat("MT5Bridge : dossier d'échange = %s\\Files\\%s",
               TerminalInfoString(TERMINAL_COMMONDATA_PATH), InpFolder);
   long mode = AccountInfoInteger(ACCOUNT_TRADE_MODE);
   PrintFormat("MT5Bridge : compte %s - cet EA ne passe aucun ordre.",
               mode == ACCOUNT_TRADE_MODE_REAL ? "RÉEL" : (mode == ACCOUNT_TRADE_MODE_DEMO ? "DÉMO" : "CONCOURS"));
   if(InpHistoryBars > 0)
      for(int i = 0; i < ArraySize(g_symbols); i++)
         for(int j = 0; j < nt; j++)
            ExportBars(g_symbols[i], g_tfs[j], g_tfnames[j], InpHistoryBars, "history");
   ExportAll();
   EventSetTimer(MathMax(1, InpIntervalSec));
   return INIT_SUCCEEDED;
  }

//+------------------------------------------------------------------+
void OnDeinit(const int reason)
  {
   EventKillTimer();
   Comment("");
  }

//+------------------------------------------------------------------+
void OnTimer()
  {
   ExportAll();
   ShowAnalysis();
  }

//+------------------------------------------------------------------+
void OnTick()
  {
   // Rien : l'export est cadencé par le timer.
  }
//+------------------------------------------------------------------+
