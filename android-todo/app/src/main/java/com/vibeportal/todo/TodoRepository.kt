package com.vibeportal.todo

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** 기기 내부(SharedPreferences)에 JSON 으로 할 일 목록을 저장한다. */
class TodoRepository(context: Context) {
    private val prefs = context.getSharedPreferences("todos", Context.MODE_PRIVATE)

    fun load(): List<Todo> {
        val raw = prefs.getString(KEY, null) ?: return emptyList()
        return try {
            val array = JSONArray(raw)
            List(array.length()) { i ->
                val o = array.getJSONObject(i)
                Todo(
                    id = o.getLong("id"),
                    title = o.getString("title"),
                    done = o.optBoolean("done", false),
                    createdAt = o.optLong("createdAt", 0L),
                )
            }
        } catch (e: Exception) {
            emptyList()
        }
    }

    fun save(todos: List<Todo>) {
        val array = JSONArray()
        todos.forEach { t ->
            array.put(
                JSONObject()
                    .put("id", t.id)
                    .put("title", t.title)
                    .put("done", t.done)
                    .put("createdAt", t.createdAt)
            )
        }
        prefs.edit().putString(KEY, array.toString()).apply()
    }

    private companion object {
        const val KEY = "todo_list"
    }
}
