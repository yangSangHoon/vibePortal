package com.vibeportal.todo

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

class TodoViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = TodoRepository(application)

    private val _todos = MutableStateFlow(repository.load())
    val todos: StateFlow<List<Todo>> = _todos.asStateFlow()

    private val _filter = MutableStateFlow(TodoFilter.ALL)
    val filter: StateFlow<TodoFilter> = _filter.asStateFlow()

    fun setFilter(filter: TodoFilter) {
        _filter.value = filter
    }

    fun add(title: String) {
        val text = title.trim()
        if (text.isEmpty()) return
        mutate { listOf(Todo(id = System.nanoTime(), title = text)) + it }
    }

    fun toggle(id: Long) = mutate { list ->
        list.map { if (it.id == id) it.copy(done = !it.done) else it }
    }

    fun rename(id: Long, title: String) {
        val text = title.trim()
        if (text.isEmpty()) return
        mutate { list -> list.map { if (it.id == id) it.copy(title = text) else it } }
    }

    fun delete(id: Long) = mutate { list -> list.filterNot { it.id == id } }

    fun restore(todo: Todo, index: Int) = mutate { list ->
        list.toMutableList().apply { add(index.coerceIn(0, size), todo) }
    }

    fun clearDone() = mutate { list -> list.filterNot { it.done } }

    private fun mutate(block: (List<Todo>) -> List<Todo>) {
        _todos.update(block)
        repository.save(_todos.value)
    }
}
