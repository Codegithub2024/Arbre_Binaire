@echo off
REM build.bat — compiler le C en WebAssembly
REM À lancer depuis le dossier frontend/

REM Activer emsdk
call C:\emsdk\emsdk_env.bat

REM Compiler
emcc ^
  ../core/arbre.c ^
  ../core/operations.c ^
  -o public/wasm/arbre.js ^
  -s WASM=1 ^
  -s FORCE_FILESYSTEM=1 ^
  -s EXPORTED_FUNCTIONS="['_malloc','_free','_arbre_creer','_arbre_liberer','_arbre_vider','_arbre_inserer','_arbre_supprimer','_arbre_rechercher_existe','_arbre_taille','_arbre_get_hauteur','_arbre_get_nb_feuilles','_arbre_get_equilibre','_arbre_get_min','_arbre_get_max','_arbre_est_vide','_arbre_profondeur','_arbre_parcours_infixe','_arbre_parcours_prefixe','_arbre_parcours_postfixe','_arbre_tous_chemins','_arbre_chemin_vers','_arbre_inserer_chaine','_arbre_inserer_aleatoire','_arbre_sauvegarder','_arbre_charger','_arbre_vers_json','_arbre_get_racine','_arbre_equilibrer','_arbre_verifier_abr']" ^
  -s EXPORTED_RUNTIME_METHODS="['ccall','cwrap','allocate','intArrayFromString','ALLOC_NORMAL','UTF8ToString','stringToUTF8','lengthBytesUTF8','HEAP32','HEAPU8','FS']" ^
  -s ALLOW_MEMORY_GROWTH=1 ^
  -s MODULARIZE=1 ^
  -s EXPORT_NAME="ArbreModule" ^
  -O2

echo.
echo Compilation terminee : public/wasm/arbre.js + public/wasm/arbre.wasm
