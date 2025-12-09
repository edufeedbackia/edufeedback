# Instrucciones para Re-evaluar Evaluaciones con Puntajes

## Problema
Las evaluaciones creadas **antes** de implementar el sistema de puntajes personalizados no tienen los campos `puntaje_maximo` y `puntaje_parcial` en sus detalles de corrección, por lo que el profesor no puede ver los puntajes por pregunta.

## Solución
Usar el script `re_evaluar_con_puntajes.py` para re-corregir evaluaciones existentes con el nuevo sistema de puntajes.

---

## Uso del Script

### 1. Re-evaluar TODA una evaluación (todos los alumnos)

```bash
cd backend
python re_evaluar_con_puntajes.py <evaluacion_id>
```

**Ejemplo:**
```bash
python re_evaluar_con_puntajes.py 5
```

Esto re-evaluará a todos los alumnos que completaron la evaluación ID 5.

### 2. Re-evaluar UN alumno específico

```bash
cd backend
python re_evaluar_con_puntajes.py <evaluacion_id> <alumno_id>
```

**Ejemplo:**
```bash
python re_evaluar_con_puntajes.py 5 12
```

Esto re-evaluará solo al alumno ID 12 en la evaluación ID 5.

---

## Qué hace el script

1. ✅ Obtiene el contenido de la evaluación y las respuestas del alumno
2. ✅ Re-ejecuta la corrección con el servicio de OpenAI actualizado
3. ✅ Genera nuevos `detalles_correccion` con `puntaje_maximo` y `puntaje_parcial`
4. ✅ Actualiza la nota y retroalimentación en la base de datos
5. ✅ Verifica que los nuevos campos estén presentes

---

## Ejemplo de salida

```
🔄 Re-evaluando 3 alumnos de la evaluación 5

Procesando: Juan Pérez (ID: 12)

📝 Re-evaluando alumno 12 en evaluación 5
   Nota actual: 6.5
   ✅ Nueva nota: 6.5
   ✅ Detalles incluyen puntaje_maximo: 3.0
   ✅ Puntaje total: 8.5 / 10.0
   ✅ Evaluación actualizada exitosamente

📊 Resumen:
   ✅ Exitosos: 3
   ❌ Fallidos: 0
```

---

## Importante

- ⚠️ Las notas pueden cambiar ligeramente debido a mejoras en el algoritmo de corrección
- ⚠️ Este proceso consume créditos de OpenAI (se re-evalúa con IA)
- ✅ Las respuestas del alumno NO se modifican, solo la corrección
- ✅ Es seguro ejecutar el script múltiples veces (sobrescribe el reporte anterior)

---

## Cómo encontrar los IDs

### Encontrar ID de una evaluación:
```sql
SELECT id, nombre, fecha FROM evaluacion ORDER BY fecha DESC;
```

### Encontrar ID de un alumno:
```sql
SELECT id, nombre, correo FROM alumno WHERE nombre LIKE '%juan%';
```

### Ver qué alumnos completaron una evaluación:
```sql
SELECT a.id, a.nombre, ae.nota
FROM alumno_evaluacion ae
JOIN alumno a ON ae.alumno_id = a.id
WHERE ae.evaluacion_id = 5 AND ae.completada = 1;
```

---

## Verificación

Después de ejecutar el script, recarga el reporte del alumno en el navegador y deberías ver:

1. ✅ Puntaje total en el encabezado: `"8.5 / 10.0 puntos"`
2. ✅ Badges amarillos en cada pregunta: `"2.5 / 3.0 pts"`

---

## Troubleshooting

### Error: "No se encontró evaluación completada"
- Verifica que el alumno haya completado la evaluación
- Verifica que los IDs sean correctos

### Error en la corrección de OpenAI
- Verifica que la API key de OpenAI esté configurada
- Verifica que haya suficientes créditos en la cuenta de OpenAI
- Revisa el log completo del error

### Los puntajes siguen sin aparecer
- Verifica que hayas recargado la página (Ctrl+Shift+R)
- Verifica que el deploy de Vercel esté completo
- Revisa la consola del navegador en busca de errores
