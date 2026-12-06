/* Módulos importados neste navegador (Ajustes → Módulo → Importar). Os arquivos da pasta modulos/ têm prioridade. */
try{const L=JSON.parse(localStorage.getItem("modulos-importados")||"[]");window.MODULOS=window.MODULOS||{};(Array.isArray(L)?L:[]).forEach(m=>{if(m&&typeof m.id==="string"&&!window.MODULOS[m.id])window.MODULOS[m.id]=Object.assign({},m,{importado:true})})}catch(e){}
