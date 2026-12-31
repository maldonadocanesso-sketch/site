#!/usr/bin/env bash
# Monta o site com o mesmo Jekyll do GitHub Pages (Ruby em C:\Ruby33-x64, gemas github-pages e tzinfo-data).
# Uso, na raiz: bash design/ferramentas/montar.sh <pasta-de-saida>
export PATH="/c/Ruby33-x64/bin:$PATH"
RUBYOPT="-rtzinfo -rtzinfo/data" github-pages build -d "${1:?pasta de saida}" 2>&1 | grep -v "^\s*from"
