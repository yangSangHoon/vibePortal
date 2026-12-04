package com.vibeportal.todo

data class Todo(
    val id: Long,
    val title: String,
    val done: Boolean = false,
    val createdAt: Long = System.currentTimeMillis(),
)

enum class TodoFilter(val label: String) {
    ALL("전체"),
    ACTIVE("진행 중"),
    DONE("완료"),
}
